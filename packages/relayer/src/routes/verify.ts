// Public verifier endpoints. These are read-only view calls, cost no gas and need no
// signature, so anyone can check a record without contacting SRC. The web app's public
// verifier screen and any third party can use them.
import { Router } from "express";
import { isHex, type Hex, type PublicClient } from "viem";
import {
  cashTrailRegistryAbi,
  messageRegistryAbi,
  supplyTrailRegistryAbi,
  whiteFlagRegistryAbi,
} from "../abi.js";
import type { Deployment } from "../config.js";
import { sendJson } from "../json.js";
import { roleName } from "../roles.js";

const MESSAGE_STATUS = ["not_found", "authentic", "revoked"] as const;
const CASH_STEP = ["allocation", "financial_service_provider", "partner", "recipient"] as const;
const WHITE_FLAG_ENTITY = ["site", "team", "convoy"] as const;
const WHITE_FLAG_STATUS = ["not_found", "not_yet_valid", "active", "expired", "withdrawn"] as const;

/// Accepts only a 32-byte hex id, which is what every registry uses as a key.
function parseId(value: string): Hex | null {
  return isHex(value) && value.length === 66 ? value : null;
}

export function verifyRoutes(publicClient: PublicClient, deployment: Deployment): Router {
  const router = Router();

  /// GET /verify/message/:hash: authentic, revoked or not found, with role and times.
  router.get("/message/:hash", async (req, res, next) => {
    const hash = parseId(req.params.hash);
    if (!hash) return void sendJson(res, 400, { error: "hash must be 32 bytes of hex" });
    try {
      const [status, role, signer, publishedAt, revokedAt] = await publicClient.readContract({
        address: deployment.messageRegistry,
        abi: messageRegistryAbi,
        functionName: "verify",
        args: [hash],
      });
      sendJson(res, 200, {
        hash,
        status: MESSAGE_STATUS[status],
        role: status === 0 ? null : roleName(role),
        signer: status === 0 ? null : signer,
        publishedAt,
        revokedAt,
      });
    } catch (error) {
      next(error);
    }
  });

  /// GET /verify/cash/:id: distribution header and its ordered steps.
  router.get("/cash/:id", async (req, res, next) => {
    const id = parseId(req.params.id);
    if (!id) return void sendJson(res, 400, { error: "id must be 32 bytes of hex" });
    try {
      const [distribution, steps] = await Promise.all([
        publicClient.readContract({
          address: deployment.cashTrailRegistry,
          abi: cashTrailRegistryAbi,
          functionName: "getDistribution",
          args: [id],
        }),
        publicClient.readContract({
          address: deployment.cashTrailRegistry,
          abi: cashTrailRegistryAbi,
          functionName: "getSteps",
          args: [id],
        }),
      ]);
      if (distribution.openedAt === 0n) return void sendJson(res, 200, { id, status: "not_found" });
      sendJson(res, 200, {
        id,
        status: "found",
        distribution,
        steps: steps.map((s, index) => ({ index, ...s, stepType: CASH_STEP[s.stepType] })),
      });
    } catch (error) {
      next(error);
    }
  });

  /// GET /verify/supply/:id: item header and its custody history.
  router.get("/supply/:id", async (req, res, next) => {
    const id = parseId(req.params.id);
    if (!id) return void sendJson(res, 400, { error: "id must be 32 bytes of hex" });
    try {
      const [item, transfers] = await Promise.all([
        publicClient.readContract({
          address: deployment.supplyTrailRegistry,
          abi: supplyTrailRegistryAbi,
          functionName: "getItem",
          args: [id],
        }),
        publicClient.readContract({
          address: deployment.supplyTrailRegistry,
          abi: supplyTrailRegistryAbi,
          functionName: "getTransfers",
          args: [id],
        }),
      ]);
      if (item.registeredAt === 0n) return void sendJson(res, 200, { id, status: "not_found" });
      sendJson(res, 200, {
        id,
        status: "found",
        item,
        transfers: transfers.map((t, index) => ({ index, ...t })),
      });
    } catch (error) {
      next(error);
    }
  });

  /// GET /verify/whiteflag/:id?at=<unix seconds>: protection status now or at a moment.
  router.get("/whiteflag/:id", async (req, res, next) => {
    const id = parseId(req.params.id);
    if (!id) return void sendJson(res, 400, { error: "id must be 32 bytes of hex" });
    const atParam = typeof req.query.at === "string" ? Number(req.query.at) : NaN;
    const at = Number.isInteger(atParam) && atParam >= 0 ? BigInt(atParam) : null;
    try {
      const [status, notification] = at === null
        ? await publicClient.readContract({
            address: deployment.whiteFlagRegistry,
            abi: whiteFlagRegistryAbi,
            functionName: "verify",
            args: [id],
          })
        : await publicClient.readContract({
            address: deployment.whiteFlagRegistry,
            abi: whiteFlagRegistryAbi,
            functionName: "statusAt",
            args: [id, at],
          });
      if (status === 0) return void sendJson(res, 200, { id, status: "not_found" });
      sendJson(res, 200, {
        id,
        status: WHITE_FLAG_STATUS[status],
        at: at ?? "now",
        notification: { ...notification, entityType: WHITE_FLAG_ENTITY[notification.entityType] },
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
