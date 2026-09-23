// HTTP surface for relaying: validates the posted forward request, hands it to the
// relayer, and exposes the nonce and EIP-712 domain a client needs to build a request.
import { Router } from "express";
import { z } from "zod";
import { isAddress, type Address } from "viem";
import { sendJson } from "../json.js";
import { RelayError, type ForwardRequest, type Relayer } from "../forwarder.js";

const hexAddress = z.string().refine((v) => isAddress(v), "not an address");
const hexBytes = z.string().regex(/^0x([0-9a-fA-F]{2})*$/, "not hex bytes");
const uintString = z.string().regex(/^\d+$/, "not an unsigned integer");

/// Body of POST /relay. Numbers travel as strings because JSON has no uint256.
export const relayBodySchema = z.object({
  from: hexAddress,
  to: hexAddress,
  value: uintString.default("0"),
  gas: uintString,
  deadline: z.number().int().nonnegative(),
  data: hexBytes,
  signature: hexBytes,
});

export type RelayBody = z.infer<typeof relayBodySchema>;

/// Converts the validated body into the bigint-typed request the relayer uses.
export function toForwardRequest(body: RelayBody): ForwardRequest {
  return {
    from: body.from as Address,
    to: body.to as Address,
    value: BigInt(body.value),
    gas: BigInt(body.gas),
    deadline: body.deadline,
    data: body.data as `0x${string}`,
    signature: body.signature as `0x${string}`,
  };
}

export function relayRoutes(relayer: Relayer): Router {
  const router = Router();

  /// POST /relay: submit a signed forward request. Returns the transaction hash and gas.
  router.post("/", async (req, res, next) => {
    const parsed = relayBodySchema.safeParse(req.body);
    if (!parsed.success) {
      sendJson(res, 400, { error: "invalid request body", issues: parsed.error.issues });
      return;
    }
    try {
      const result = await relayer.relay(toForwardRequest(parsed.data));
      sendJson(res, 200, result);
    } catch (error) {
      if (error instanceof RelayError) {
        sendJson(res, error.status, { error: error.message });
        return;
      }
      next(error);
    }
  });

  /// GET /relay/domain: EIP-712 domain the client signs against.
  router.get("/domain", (_req, res) => {
    sendJson(res, 200, relayer.domain());
  });

  /// GET /relay/nonce/:address: the forwarder nonce to put in the next request.
  router.get("/nonce/:address", async (req, res, next) => {
    const address = req.params.address;
    if (!isAddress(address)) {
      sendJson(res, 400, { error: "not an address" });
      return;
    }
    try {
      sendJson(res, 200, { address, nonce: await relayer.nonce(address) });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
