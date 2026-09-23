// In-memory IdentityProvider for tests and for running the platform without sandbox
// access. It behaves like Neuro from the outside: one approved identity, deterministic
// signatures (HMAC over the data with a local secret) and a small key-value vault.
import { randomUUID } from "node:crypto";
import { hmacBase64 } from "../crypto.js";
import type {
  AccountInfo,
  IdentityProvider,
  IdentitySignature,
  LegalIdentity,
  PrivateRecord,
} from "../types.js";

export type MockProviderOptions = {
  userName?: string;
  legalId?: string;
  /// Secret used to produce signatures. Any string; tests can fix it for stable output.
  secret?: string;
};

export class MockIdentityProvider implements IdentityProvider {
  readonly name = "mock" as const;
  private readonly userName: string;
  private readonly identity: LegalIdentity;
  private readonly secret: string;
  private readonly vault = new Map<string, PrivateRecord>();

  constructor(options: MockProviderOptions = {}) {
    this.userName = options.userName ?? "mock-src";
    this.secret = options.secret ?? randomUUID();
    this.identity = {
      id: options.legalId ?? "mock-legal-id",
      state: "approved",
      provider: "mock",
      properties: { FN: "Mock", LN: "Identity" },
    };
  }

  async whoAmI(): Promise<AccountInfo> {
    return { userName: this.userName, identities: [this.identity] };
  }

  async getIdentity(legalId: string): Promise<LegalIdentity | null> {
    return legalId === this.identity.id ? this.identity : null;
  }

  async signData(data: Uint8Array): Promise<IdentitySignature> {
    return {
      provider: "mock",
      legalId: this.identity.id,
      keyId: "mock-key",
      algorithm: { localName: "hmac-sha256", namespace: "urn:faltkedja:mock" },
      signatureBase64: hmacBase64(this.secret, Buffer.from(data).toString("base64")),
    };
  }

  /// Lets a test check a mock signature without knowing the secret.
  async verifyMockSignature(data: Uint8Array, signatureBase64: string): Promise<boolean> {
    return (await this.signData(data)).signatureBase64 === signatureBase64;
  }

  async storePrivate(type: string, tags: Record<string, string>): Promise<{ id: string }> {
    const id = randomUUID();
    this.vault.set(id, { id, type, tags: { ...tags } });
    return { id };
  }

  async loadPrivate(id: string): Promise<PrivateRecord | null> {
    const record = this.vault.get(id);
    return record ? { ...record, tags: { ...record.tags } } : null;
  }
}
