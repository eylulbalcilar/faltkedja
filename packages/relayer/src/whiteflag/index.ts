// Off-chain index for the White Flag Register: the notification document behind each
// on-chain protection hash, the label behind each entity id, and the legal identity
// signature over the document. Entities are sites, teams and convoys; the document names
// what is protected, when and on what basis, never individuals.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { keccak256, stringToBytes, type Hex } from "viem";
import { hashJson } from "../cash/hash.js";

export type EntityTypeName = "site" | "team" | "convoy";
export const ENTITY_TYPES: EntityTypeName[] = ["site", "team", "convoy"];

/// Signature made with the platform's legal identity over the document hash, plus the
/// public key a third party needs to check it without contacting Neuro or SRC.
export type DocumentSignature = {
  provider: string;
  legalId: string;
  keyId: string;
  algorithm: { localName: string; namespace: string };
  signatureBase64: string;
  publicKey: { algorithm: string; base64: string } | null;
};

export type NotificationRecord = {
  id: Hex;
  reference: string;
  entityType: EntityTypeName;
  entityLabel: string;
  entityId: Hex;
  document: string;
  protectionHash: Hex;
  externalRef: string;
  externalRefHash: Hex;
  validFrom: string;
  validUntil: string;
  signature: DocumentSignature | null;
  createdAt: string;
};

const ZERO: Hex = "0x0000000000000000000000000000000000000000000000000000000000000000";

export function notificationId(reference: string): Hex {
  return keccak256(stringToBytes(reference.trim()));
}

/// Entity id from its label: a site, team or convoy name, never a person.
export function entityId(label: string): Hex {
  return keccak256(stringToBytes(label.trim()));
}

/// The White Flag Protocol reference as bytes32: hash of the string, zero when empty.
export function externalRefHash(ref: string): Hex {
  return ref.trim() ? keccak256(stringToBytes(ref.trim())) : ZERO;
}

export class WhiteFlagIndex {
  private readonly notifications = new Map<string, NotificationRecord>();

  constructor(private readonly file: string | null) {
    if (file && existsSync(file)) {
      const stored = JSON.parse(readFileSync(file, "utf8")) as NotificationRecord[];
      for (const n of stored) this.notifications.set(n.id.toLowerCase(), n);
    }
  }

  /// Builds the record and the hashes the programme signs into register(). Idempotent.
  create(input: {
    reference: string;
    entityType: EntityTypeName;
    entityLabel: string;
    document: string;
    externalRef: string;
    validFrom: bigint;
    validUntil: bigint;
  }): NotificationRecord {
    const id = notificationId(input.reference);
    const existing = this.notifications.get(id.toLowerCase());
    if (existing) return existing;
    const reference = input.reference.trim();
    const record: NotificationRecord = {
      id,
      reference,
      entityType: input.entityType,
      entityLabel: input.entityLabel.trim(),
      entityId: entityId(input.entityLabel),
      document: input.document,
      protectionHash: hashJson({
        reference,
        entityType: input.entityType,
        entityLabel: input.entityLabel.trim(),
        document: input.document,
        validFrom: input.validFrom.toString(),
        validUntil: input.validUntil.toString(),
      }),
      externalRef: input.externalRef.trim(),
      externalRefHash: externalRefHash(input.externalRef),
      validFrom: input.validFrom.toString(),
      validUntil: input.validUntil.toString(),
      signature: null,
      createdAt: new Date().toISOString(),
    };
    this.notifications.set(id.toLowerCase(), record);
    this.persist();
    return record;
  }

  attachSignature(id: Hex, signature: DocumentSignature): NotificationRecord {
    const record = this.notifications.get(id.toLowerCase());
    if (!record) throw new Error("unknown notification");
    record.signature = signature;
    this.persist();
    return record;
  }

  get(id: Hex): NotificationRecord | undefined {
    return this.notifications.get(id.toLowerCase());
  }

  findByReference(reference: string): NotificationRecord | undefined {
    return this.get(notificationId(reference));
  }

  list(): NotificationRecord[] {
    return [...this.notifications.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  private persist(): void {
    if (!this.file) return;
    mkdirSync(dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.list(), null, 2));
    renameSync(tmp, this.file);
  }
}
