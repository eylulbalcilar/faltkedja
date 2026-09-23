// White Flag Register endpoints. Registering on the ledger goes through /relay with the
// programme's signature; these routes prepare the record, sign the document with the
// platform's legal identity, and read the ledger merged with the record and the
// signature check. The signature check runs locally with the identity's public key, so a
// third party can repeat it without Neuro or SRC.
import { Router } from "express";
import { hexToBytes, isHex, type Hex, type PublicClient } from "viem";
import { z } from "zod";
import { verifyIdentitySignature, type IdentityProvider } from "@faltkedja/identity";
import { whiteFlagRegistryAbi } from "../abi.js";
import type { Deployment } from "../config.js";
import { sendJson } from "../json.js";
import { ENTITY_TYPES, type DocumentSignature, type EntityTypeName, type WhiteFlagIndex } from "../whiteflag/index.js";

const STATUS = ["not_found", "not_yet_valid", "active", "expired", "withdrawn"] as const;

const createBodySchema = z.object({
  reference: z.string().trim().min(1).max(64),
  entityType: z.enum(["site", "team", "convoy"]),
  entityLabel: z.string().trim().min(1).max(120),
  document: z.string().trim().min(1).max(4000),
  externalRef: z.string().trim().max(120).default(""),
  validFrom: z.string().regex(/^\d+$/),
  validUntil: z.string().regex(/^\d+$/).default("0"),
});

export function whiteFlagRoutes(publicClient: PublicClient, deployment: Deployment, index: WhiteFlagIndex, identity: IdentityProvider): Router {
  const router = Router();

  function parseId(value: string): Hex | null {
    return isHex(value) && value.length === 66 ? value : null;
  }

  /// Ledger status now or at a given unix time, plus the on-chain record fields.
  async function chainView(id: Hex, at: bigint | null) {
    const [state, n] =
      at === null
        ? await publicClient.readContract({ address: deployment.whiteFlagRegistry, abi: whiteFlagRegistryAbi, functionName: "verify", args: [id] })
        : await publicClient.readContract({ address: deployment.whiteFlagRegistry, abi: whiteFlagRegistryAbi, functionName: "statusAt", args: [id, at] });
    return {
      status: STATUS[state],
      at: at ?? "now",
      registered: n.registeredAt !== 0n,
      registeredBy: n.registeredBy,
      registeredAt: n.registeredAt,
      entityTypeOnChain: ENTITY_TYPES[n.entityType] as EntityTypeName,
      entityIdOnChain: n.entityId,
      protectionHashOnChain: n.protectionHash,
      externalRefOnChain: n.externalRef,
      validFromOnChain: n.validFrom,
      validUntilOnChain: n.validUntil,
      withdrawnAt: n.withdrawnAt,
      withdrawnBy: n.withdrawnBy,
    };
  }

  /// Checks the stored legal identity signature against the document hash. "verified"
  /// means it was checked here with the public key; anyone can repeat that check.
  function signatureCheck(record: { protectionHash: Hex; signature: DocumentSignature | null }) {
    if (!record.signature) return { state: "none" as const };
    if (!record.signature.publicKey) return { state: "not_verifiable" as const, provider: record.signature.provider };
    try {
      const valid = verifyIdentitySignature(hexToBytes(record.protectionHash), record.signature.signatureBase64, record.signature.publicKey);
      return { state: valid ? ("verified" as const) : ("invalid" as const), provider: record.signature.provider, legalId: record.signature.legalId };
    } catch (error) {
      return { state: "not_verifiable" as const, provider: record.signature.provider, reason: error instanceof Error ? error.message : String(error) };
    }
  }

  /// POST /whiteflag/notifications: create the record, sign it with the legal identity,
  /// return everything the programme signs into register().
  router.post("/notifications", async (req, res, next) => {
    const parsed = createBodySchema.safeParse(req.body);
    if (!parsed.success) return void sendJson(res, 400, { error: "invalid body", issues: parsed.error.issues });
    const { validFrom, validUntil } = parsed.data;
    if (BigInt(validUntil) !== 0n && BigInt(validUntil) <= BigInt(validFrom)) {
      return void sendJson(res, 400, { error: "validUntil must be after validFrom, or 0 for open-ended" });
    }
    try {
      let record = index.create({ ...parsed.data, validFrom: BigInt(validFrom), validUntil: BigInt(validUntil) });
      if (!record.signature) {
        const signed = await identity.signData(hexToBytes(record.protectionHash));
        const me = await identity.whoAmI();
        const owner = me.identities.find((i) => i.id === signed.legalId);
        record = index.attachSignature(record.id, {
          provider: signed.provider,
          legalId: signed.legalId,
          keyId: signed.keyId,
          algorithm: signed.algorithm,
          signatureBase64: signed.signatureBase64,
          publicKey: owner?.publicKey ?? null,
        });
      }
      sendJson(res, 200, { ...record, entityTypeEnum: ENTITY_TYPES.indexOf(record.entityType), signatureCheck: signatureCheck(record) });
    } catch (error) {
      next(error);
    }
  });

  /// GET /whiteflag/notifications: known notifications with their current status.
  router.get("/notifications", async (_req, res, next) => {
    try {
      const records = index.list().slice(0, 100);
      const result = await Promise.all(
        records.map(async (r) => {
          const chain = await chainView(r.id, null);
          return { ...r, status: chain.status, registered: chain.registered };
        }),
      );
      sendJson(res, 200, { notifications: result });
    } catch (error) {
      next(error);
    }
  });

  /// GET /whiteflag/notifications/:idOrReference?at=<unix seconds>: record, ledger status
  /// now or at a moment, and the signature check.
  router.get("/notifications/:key", async (req, res, next) => {
    const key = req.params.key;
    const record = parseId(key) ? index.get(key as Hex) : index.findByReference(key);
    if (!record) return void sendJson(res, 404, { error: "unknown notification" });
    const atParam = typeof req.query.at === "string" && /^\d+$/.test(req.query.at) ? BigInt(req.query.at) : null;
    try {
      sendJson(res, 200, { ...record, ...(await chainView(record.id, atParam)), signatureCheck: signatureCheck(record) });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
