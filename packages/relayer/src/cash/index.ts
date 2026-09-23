// Off-chain index for Cash Trail: the distribution records and the step payloads behind
// the hashes on-chain. What is public here is what the ledger already implies (reference,
// currency, step details such as a provider name or a transfer reference). Recipient
// records are not here at all: they live in the identity layer's vault, and this index
// only keeps the vault id and salt whose hash is on-chain, never returned publicly.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Hex } from "viem";
import { distributionId, hashJson, type JsonValue } from "./hash.js";

export type StepTypeName = "allocation" | "financial_service_provider" | "partner" | "recipient";
export const STEP_TYPES: StepTypeName[] = ["allocation", "financial_service_provider", "partner", "recipient"];

export type DistributionRecord = {
  id: Hex;
  reference: string;
  currency: string;
  notes: string;
  allocationHash: Hex;
  createdAt: string;
};

/// One prepared step. `detail` is public. `secret` exists only for recipient steps and is
/// never sent to clients; it is what the on-chain payload hash was computed from.
export type StepPayload = {
  distributionId: Hex;
  stepType: StepTypeName;
  payloadHash: Hex;
  detail: Record<string, string>;
  secret?: { vaultId: string; salt: string };
  createdAt: string;
};

type Stored = { distributions: DistributionRecord[]; payloads: StepPayload[] };

export class CashIndex {
  private readonly distributions = new Map<string, DistributionRecord>();
  private readonly payloads = new Map<string, StepPayload>();

  constructor(private readonly file: string | null) {
    if (file && existsSync(file)) {
      const stored = JSON.parse(readFileSync(file, "utf8")) as Stored;
      for (const d of stored.distributions) this.distributions.set(d.id.toLowerCase(), d);
      for (const p of stored.payloads) this.payloads.set(p.payloadHash.toLowerCase(), p);
    }
  }

  /// Creates the off-chain allocation record and returns it with the id and the hash the
  /// programme signs into openDistribution. Idempotent per reference.
  createDistribution(input: { reference: string; currency: string; notes: string }): DistributionRecord {
    const id = distributionId(input.reference);
    const existing = this.distributions.get(id.toLowerCase());
    if (existing) return existing;
    const allocation: JsonValue = { reference: input.reference.trim(), currency: input.currency, notes: input.notes };
    const record: DistributionRecord = {
      id,
      reference: input.reference.trim(),
      currency: input.currency,
      notes: input.notes,
      allocationHash: hashJson(allocation),
      createdAt: new Date().toISOString(),
    };
    this.distributions.set(id.toLowerCase(), record);
    this.persist();
    return record;
  }

  getDistribution(id: Hex): DistributionRecord | undefined {
    return this.distributions.get(id.toLowerCase());
  }

  findByReference(reference: string): DistributionRecord | undefined {
    return this.getDistribution(distributionId(reference));
  }

  listDistributions(): DistributionRecord[] {
    return [...this.distributions.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /// Stores a prepared step payload under its hash.
  addPayload(payload: Omit<StepPayload, "payloadHash" | "createdAt">): StepPayload {
    const hashed: JsonValue = payload.secret ? payload.secret : payload.detail;
    const full: StepPayload = { ...payload, payloadHash: hashJson(hashed), createdAt: new Date().toISOString() };
    this.payloads.set(full.payloadHash.toLowerCase(), full);
    this.persist();
    return full;
  }

  /// Public view of a payload: detail only, never the vault id or salt.
  getPayloadPublic(hash: Hex): Omit<StepPayload, "secret"> | undefined {
    const payload = this.payloads.get(hash.toLowerCase());
    if (!payload) return undefined;
    const { secret: _secret, ...publicPart } = payload;
    return publicPart;
  }

  private persist(): void {
    if (!this.file) return;
    mkdirSync(dirname(this.file), { recursive: true });
    const stored: Stored = { distributions: this.listDistributions(), payloads: [...this.payloads.values()] };
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(stored, null, 2));
    renameSync(tmp, this.file);
  }
}
