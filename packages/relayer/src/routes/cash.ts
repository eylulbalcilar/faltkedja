// Cash Trail endpoints. Writing to the ledger still happens through /relay with the
// user's signature; these routes prepare the off-chain records and hashes a user signs,
// and read the ledger merged with those records. Recipient records go to the identity
// layer's vault and never appear in a response.
import { Router } from "express";
import { isHex, type Hex, type PublicClient } from "viem";
import { z } from "zod";
import type { IdentityProvider } from "@faltkedja/identity";
import { cashTrailRegistryAbi } from "../abi.js";
import type { Deployment } from "../config.js";
import { sendJson } from "../json.js";
import { recipientPayload } from "../cash/hash.js";
import { STEP_TYPES, type CashIndex, type StepTypeName } from "../cash/index.js";

const createBodySchema = z.object({
  reference: z.string().trim().min(1).max(64),
  currency: z.string().trim().min(3).max(3).toUpperCase(),
  notes: z.string().max(500).default(""),
});

/// Step detail is short, public and free of personal data by construction: a small map of
/// labelled strings such as provider name or transfer reference. The recipient step gets
/// its own field whose content goes to the vault, not into `detail`.
const shortMap = z.record(z.string().min(1).max(32), z.string().max(200)).refine((m) => Object.keys(m).length <= 8, "too many fields");

/// Recipient records are kept small on purpose: the sandbox vault cannot return items
/// above roughly 100 characters of tag content, and the provider refuses an id it cannot
/// read back. Four short fields cover the prototype.
const recipientMap = z.record(z.string().min(1).max(16), z.string().max(40)).refine((m) => Object.keys(m).length <= 4, "at most four fields");

const prepareBodySchema = z.object({
  stepType: z.enum(["financial_service_provider", "partner", "recipient"]),
  detail: shortMap.default({}),
  recipient: recipientMap.optional(),
});

export function cashRoutes(publicClient: PublicClient, deployment: Deployment, index: CashIndex, identity: IdentityProvider): Router {
  const router = Router();

  function parseId(value: string): Hex | null {
    return isHex(value) && value.length === 66 ? value : null;
  }

  /// Ledger view of a distribution: header and steps, with step types named.
  async function chainView(id: Hex) {
    const [distribution, steps] = await Promise.all([
      publicClient.readContract({ address: deployment.cashTrailRegistry, abi: cashTrailRegistryAbi, functionName: "getDistribution", args: [id] }),
      publicClient.readContract({ address: deployment.cashTrailRegistry, abi: cashTrailRegistryAbi, functionName: "getSteps", args: [id] }),
    ]);
    return {
      opened: distribution.openedAt !== 0n,
      openedBy: distribution.openedBy,
      openedAt: distribution.openedAt,
      allocationHash: distribution.allocationHash,
      steps: steps.map((s, i) => ({
        index: i,
        stepType: STEP_TYPES[s.stepType] as StepTypeName,
        actor: s.actor,
        payloadHash: s.payloadHash,
        amount: s.amount,
        recordedAt: s.recordedAt,
        detail: index.getPayloadPublic(s.payloadHash)?.detail ?? null,
      })),
    };
  }

  /// POST /cash/distributions: create the allocation record, get the id and hash to sign.
  router.post("/distributions", (req, res) => {
    const parsed = createBodySchema.safeParse(req.body);
    if (!parsed.success) return void sendJson(res, 400, { error: "invalid body", issues: parsed.error.issues });
    sendJson(res, 200, index.createDistribution(parsed.data));
  });

  /// GET /cash/distributions: all known distributions with their ledger state.
  router.get("/distributions", async (_req, res, next) => {
    try {
      const records = index.listDistributions().slice(0, 100);
      const result = await Promise.all(
        records.map(async (r) => {
          const chain = await chainView(r.id);
          return { ...r, opened: chain.opened, openedAt: chain.openedAt, stepCount: chain.steps.length };
        }),
      );
      sendJson(res, 200, { distributions: result });
    } catch (error) {
      next(error);
    }
  });

  /// GET /cash/distributions/:idOrReference: record plus ledger steps with public detail.
  router.get("/distributions/:key", async (req, res, next) => {
    const key = req.params.key;
    const record = parseId(key) ? index.getDistribution(key as Hex) : index.findByReference(key);
    if (!record) return void sendJson(res, 404, { error: "unknown distribution" });
    try {
      sendJson(res, 200, { ...record, ...(await chainView(record.id)) });
    } catch (error) {
      next(error);
    }
  });

  /// POST /cash/distributions/:id/steps/prepare: build the payload for one step and
  /// return the hash to sign. For a recipient step the given record is stored in the
  /// vault first and only {vaultId, salt} is hashed.
  router.post("/distributions/:id/steps/prepare", async (req, res, next) => {
    const id = parseId(req.params.id);
    if (!id) return void sendJson(res, 400, { error: "id must be 32 bytes of hex" });
    if (!index.getDistribution(id)) return void sendJson(res, 404, { error: "unknown distribution" });
    const parsed = prepareBodySchema.safeParse(req.body);
    if (!parsed.success) return void sendJson(res, 400, { error: "invalid body", issues: parsed.error.issues });
    const { stepType, detail, recipient } = parsed.data;
    try {
      if (stepType === "recipient") {
        if (!recipient || Object.keys(recipient).length === 0) {
          return void sendJson(res, 400, { error: "recipient record is required for a recipient step" });
        }
        // The vault item carries the short programme reference, not the 66-character id.
        const reference = index.getDistribution(id)!.reference;
        const stored = await identity.storePrivate("cash-recipient", { distribution: reference, ...recipient });
        const payload = index.addPayload({ distributionId: id, stepType, detail, secret: recipientPayload(stored.id) });
        return void sendJson(res, 200, { payloadHash: payload.payloadHash, stepType, detail, recipientStored: identity.name });
      }
      const payload = index.addPayload({ distributionId: id, stepType, detail });
      sendJson(res, 200, { payloadHash: payload.payloadHash, stepType, detail });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
