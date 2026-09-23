// Message index endpoints. Writing here needs no signature: the on-chain proof already
// exists, and the route only accepts a text whose hash the registry reports as
// published. Reading is public, like the verifier.
import { Router } from "express";
import { isHex, type Hex, type PublicClient } from "viem";
import { z } from "zod";
import { messageRegistryAbi } from "../abi.js";
import type { Deployment } from "../config.js";
import { sendJson } from "../json.js";
import { roleName } from "../roles.js";
import { messageHash } from "../messages/hash.js";
import type { MessageIndex } from "../messages/index.js";

const MESSAGE_STATUS = ["not_found", "authentic", "revoked"] as const;

const recordBodySchema = z.object({
  text: z.string().min(1).max(4000),
  language: z.string().min(2).max(16).default("und"),
});

export function messageRoutes(publicClient: PublicClient, deployment: Deployment, index: MessageIndex): Router {
  const router = Router();

  /// Reads the on-chain status of one hash.
  async function status(hash: Hex) {
    const [state, role, signer, publishedAt, revokedAt] = await publicClient.readContract({
      address: deployment.messageRegistry,
      abi: messageRegistryAbi,
      functionName: "verify",
      args: [hash],
    });
    return {
      status: MESSAGE_STATUS[state],
      role: state === 0 ? null : roleName(role),
      signer: state === 0 ? null : signer,
      publishedAt,
      revokedAt,
    };
  }

  /// Reads the status, retrying a few times. Public RPC endpoints are load balanced and a
  /// node can lag a block or two behind the one that mined the transaction, so a hash
  /// published a second ago may briefly read as not found.
  async function statusWithRetry(hash: Hex, tries = 6, delayMs = 1500) {
    for (let attempt = 1; ; attempt++) {
      const result = await status(hash);
      if (result.status !== "not_found" || attempt >= tries) return result;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }

  /// POST /messages: record the official text of a hash that is already on-chain.
  router.post("/", async (req, res, next) => {
    const parsed = recordBodySchema.safeParse(req.body);
    if (!parsed.success) return void sendJson(res, 400, { error: "invalid body", issues: parsed.error.issues });
    try {
      const hash = messageHash(parsed.data.text);
      const chain = await statusWithRetry(hash);
      if (chain.status === "not_found") {
        return void sendJson(res, 409, { error: "this text is not published on-chain", hash });
      }
      const entry = index.add(parsed.data.text, parsed.data.language);
      sendJson(res, 200, { ...entry, ...chain });
    } catch (error) {
      next(error);
    }
  });

  /// GET /messages: all recorded messages with their current on-chain status.
  router.get("/", async (_req, res, next) => {
    try {
      const entries = index.list().slice(0, 100);
      const withStatus = await Promise.all(entries.map(async (e) => ({ ...e, ...(await status(e.hash)) })));
      sendJson(res, 200, { messages: withStatus });
    } catch (error) {
      next(error);
    }
  });

  /// GET /messages/:key: one message by hash or short code, with on-chain status.
  router.get("/:key", async (req, res, next) => {
    const key = req.params.key;
    const entry = isHex(key) && key.length === 66 ? index.get(key) : index.getByShortCode(key);
    if (!entry) return void sendJson(res, 404, { error: "no recorded message for this key" });
    try {
      sendJson(res, 200, { ...entry, ...(await status(entry.hash)) });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
