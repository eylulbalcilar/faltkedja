// IdentityProvider backed by the Neuro Agent API. Uses only what the platform needs:
// Account/Login, Legal/GetIdentities, Legal/GetIdentity, Legal/SignData,
// Crypto/GetPublicKey, Storage/StoreInVault and Storage/GetFromVault.
// It never creates accounts, keys or identities on its own; those are set up once by
// the Product Owner (sandbox bundle or a manual API call) and referenced from .env.
import { hmacBase64, joinMessage } from "../crypto.js";
import type {
  AccountInfo,
  IdentityProvider,
  IdentitySignature,
  IdentityState,
  LegalIdentity,
  PrivateRecord,
} from "../types.js";
import { NeuroClient } from "./client.js";

export type NeuroProviderOptions = {
  client: NeuroClient;
  /// Id of the account's signing key and the password that protects it.
  keyId: string;
  keyPassword: string;
  /// Account password, needed for the request signature on signed calls.
  accountPassword: string;
  /// Legal identity to sign with. Empty means the first approved identity of the account.
  legalId?: string;
};

/// Shape of the Identity object as far as this provider reads it. Observed on the sandbox:
/// `property` is an array of name and value pairs, `status.state` the review state,
/// `status.from` and `status.to` the validity period, and `clientPublicKey` holds one
/// entry named after the curve (for example `ed448`) with the raw key in `pub`.
type NeuroIdentity = {
  id?: string;
  status?: { state?: string; from?: string; to?: string };
  property?: Array<{ name: string; value: string }>;
  Properties?: Array<{ name: string; value: string }>;
  clientPublicKey?: Record<string, { pub?: string } | unknown>;
  [key: string]: unknown;
};

type Algorithm = { localName: string; namespace: string };

export class NeuroIdentityProvider implements IdentityProvider {
  readonly name = "neuro" as const;
  private algorithm: Algorithm | null = null;
  private legalId: string | null;

  constructor(private readonly options: NeuroProviderOptions) {
    this.legalId = options.legalId?.trim() || null;
  }

  async whoAmI(): Promise<AccountInfo> {
    const { Identities } = await this.options.client.call<{ Identities: NeuroIdentity[] }>("Legal/GetIdentities", {});
    return {
      userName: this.options.client.userName,
      identities: Identities.map(toLegalIdentity),
    };
  }

  async getIdentity(legalId: string): Promise<LegalIdentity | null> {
    try {
      const { Identity } = await this.options.client.call<{ Identity: NeuroIdentity }>("Legal/GetIdentity", { legalId });
      return toLegalIdentity(Identity);
    } catch {
      return null;
    }
  }

  /// Legal/SignData with the two signatures the API requires:
  ///   s1 = userName:host:localName:namespace:keyId
  ///   keySignature = HMAC(keyPassword, s1)
  ///   requestSignature = HMAC(accountPassword, s1:keySignature:dataBase64:legalId)
  async signData(data: Uint8Array): Promise<IdentitySignature> {
    const algorithm = await this.resolveAlgorithm();
    const legalId = await this.resolveLegalId();
    const { client, keyId, keyPassword, accountPassword } = this.options;

    const dataBase64 = Buffer.from(data).toString("base64");
    const s1 = joinMessage(client.userName, client.host, algorithm.localName, algorithm.namespace, keyId);
    const keySignature = hmacBase64(keyPassword, s1);
    const requestSignature = hmacBase64(accountPassword, joinMessage(s1, keySignature, dataBase64, legalId));

    const { Signature } = await client.call<{ Signature: string }>("Legal/SignData", {
      keyId,
      legalId,
      dataBase64,
      keySignature,
      requestSignature,
    });
    return { provider: "neuro", legalId, keyId, algorithm, signatureBase64: Signature };
  }

  /// Storage/StoreInVault: encrypted storage on the Neuron. Returns the opaque vault id.
  /// The item is read back at once before the id is returned: the sandbox accepts items
  /// it then cannot return (observed above roughly 100 characters of tag content), and
  /// an id that cannot be read must never end up hashed on the ledger.
  async storePrivate(type: string, tags: Record<string, string>): Promise<{ id: string }> {
    const { vaultId } = await this.options.client.call<{ vaultId: string }>("Storage/StoreInVault", {
      type,
      Tags: Object.entries(tags).map(([name, value]) => ({ name, value })),
    });
    try {
      await this.options.client.call("Storage/GetFromVault", { vaultId, masked: false });
    } catch (error) {
      throw new Error("the vault accepted the record but cannot return it; keep records short", { cause: error });
    }
    return { id: vaultId };
  }

  async loadPrivate(id: string): Promise<PrivateRecord | null> {
    try {
      const item = await this.options.client.call<{
        vaultId: string;
        type?: string;
        Tags: Array<{ name: string; value: string }>;
      }>("Storage/GetFromVault", { vaultId: id, masked: false });
      return {
        id: item.vaultId,
        type: item.type ?? "",
        tags: Object.fromEntries(item.Tags.map((t) => [t.name, t.value])),
      };
    } catch {
      return null;
    }
  }

  /// The signing key's algorithm, read once from Crypto/GetPublicKey with our key id.
  async resolveAlgorithm(): Promise<Algorithm> {
    if (this.algorithm) return this.algorithm;
    const { Algorithm } = await this.options.client.call<{ Algorithm: Algorithm }>("Crypto/GetPublicKey", {
      keyId: this.options.keyId,
    });
    this.algorithm = { localName: Algorithm.localName, namespace: Algorithm.namespace };
    return this.algorithm;
  }

  /// The configured legal id, or the first approved identity of the account.
  async resolveLegalId(): Promise<string> {
    if (this.legalId) return this.legalId;
    const { identities } = await this.whoAmI();
    const approved = identities.find((i) => i.state === "approved");
    if (!approved) throw new Error("the Neuro account has no approved legal identity to sign with");
    this.legalId = approved.id;
    return approved.id;
  }
}

/// Normalises an Identity object from the API into the provider-neutral shape.
function toLegalIdentity(identity: NeuroIdentity): LegalIdentity {
  const rawProps = identity.property ?? identity.Properties ?? [];
  const result: LegalIdentity = {
    id: String(identity.id ?? ""),
    state: toState(identity.status?.state),
    provider: "neuro",
    properties: Object.fromEntries(rawProps.map((p) => [p.name, p.value])),
  };
  if (identity.status?.from) result.validFrom = identity.status.from;
  if (identity.status?.to) result.validTo = identity.status.to;
  const publicKey = toPublicKey(identity.clientPublicKey);
  if (publicKey) result.publicKey = publicKey;
  return result;
}

/// Picks the curve entry out of clientPublicKey, skipping the XML bookkeeping fields.
function toPublicKey(clientPublicKey: NeuroIdentity["clientPublicKey"]): LegalIdentity["publicKey"] | undefined {
  if (!clientPublicKey) return undefined;
  for (const [name, value] of Object.entries(clientPublicKey)) {
    if (name.startsWith("__") || name === "xmlns") continue;
    const pub = (value as { pub?: unknown })?.pub;
    if (typeof pub === "string") return { algorithm: name, base64: pub };
  }
  return undefined;
}

function toState(state: string | undefined): IdentityState {
  switch ((state ?? "").toLowerCase()) {
    case "created":
      return "created";
    case "approved":
      return "approved";
    case "rejected":
      return "rejected";
    case "obsoleted":
      return "obsoleted";
    case "compromised":
      return "compromised";
    default:
      return "unknown";
  }
}
