// Supply Trail endpoints. Ledger writes go through /relay with the user's signature;
// these routes prepare item and location records and read the ledger merged with them.
import { Router } from "express";
import { isAddress, isHex, type Address, type Hex, type PublicClient } from "viem";
import { z } from "zod";
import { supplyTrailRegistryAbi, rolesAbi } from "../abi.js";
import type { Deployment } from "../config.js";
import { sendJson } from "../json.js";
import { ROLE_IDS } from "../roles.js";
import type { SupplyIndex } from "../supply/index.js";

const createBodySchema = z.object({
  reference: z.string().trim().min(1).max(64),
  description: z.string().trim().min(1).max(200),
  quantity: z.string().regex(/^\d+$/).refine((v) => BigInt(v) > 0n, "quantity must be positive"),
  plan: z.array(z.string().trim().min(1).max(80)).max(10).default([]),
});

const locationBodySchema = z.object({ label: z.string().trim().min(1).max(80) });

export function supplyRoutes(publicClient: PublicClient, deployment: Deployment, index: SupplyIndex): Router {
  const router = Router();

  function parseId(value: string): Hex | null {
    return isHex(value) && value.length === 66 ? value : null;
  }

  /// Ledger view of one item: header, custody, and transfers with location labels.
  async function chainView(id: Hex) {
    const [item, transfers] = await Promise.all([
      publicClient.readContract({ address: deployment.supplyTrailRegistry, abi: supplyTrailRegistryAbi, functionName: "getItem", args: [id] }),
      publicClient.readContract({ address: deployment.supplyTrailRegistry, abi: supplyTrailRegistryAbi, functionName: "getTransfers", args: [id] }),
    ]);
    return {
      registered: item.registeredAt !== 0n,
      registeredBy: item.registeredBy,
      registeredAt: item.registeredAt,
      quantityOnChain: item.quantity,
      custodian: item.custodian,
      pendingCustodian: item.pendingCustodian,
      transfers: transfers.map((t, i) => ({
        index: i,
        from: t.from,
        to: t.to,
        locationHash: t.locationHash,
        location: index.locationLabel(t.locationHash),
        handedOverAt: t.handedOverAt,
        acceptedAt: t.acceptedAt,
        cancelledAt: t.cancelledAt,
        status: t.cancelledAt !== 0n ? "cancelled" : t.acceptedAt !== 0n ? "accepted" : "pending",
      })),
    };
  }

  /// POST /supply/items: create the item record; returns the id and hash to sign.
  router.post("/items", (req, res) => {
    const parsed = createBodySchema.safeParse(req.body);
    if (!parsed.success) return void sendJson(res, 400, { error: "invalid body", issues: parsed.error.issues });
    const { reference, description, quantity, plan } = parsed.data;
    sendJson(res, 200, index.createItem({ reference, description, quantity: BigInt(quantity), plan }));
  });

  /// POST /supply/locations: register a location label; returns its hash for handOver.
  router.post("/locations", (req, res) => {
    const parsed = locationBodySchema.safeParse(req.body);
    if (!parsed.success) return void sendJson(res, 400, { error: "invalid body", issues: parsed.error.issues });
    sendJson(res, 200, index.addLocation(parsed.data.label));
  });

  /// GET /supply/items: known items with custody state.
  router.get("/items", async (_req, res, next) => {
    try {
      const records = index.listItems().slice(0, 100);
      const result = await Promise.all(
        records.map(async (r) => {
          const chain = await chainView(r.id);
          return { ...r, registered: chain.registered, custodian: chain.custodian, pendingCustodian: chain.pendingCustodian, transferCount: chain.transfers.length };
        }),
      );
      sendJson(res, 200, { items: result });
    } catch (error) {
      next(error);
    }
  });

  /// GET /supply/items/:idOrReference: record plus custody history.
  router.get("/items/:key", async (req, res, next) => {
    const key = req.params.key;
    const record = parseId(key) ? index.getItem(key as Hex) : index.findByReference(key);
    if (!record) return void sendJson(res, 404, { error: "unknown item" });
    try {
      sendJson(res, 200, { ...record, ...(await chainView(record.id)) });
    } catch (error) {
      next(error);
    }
  });

  /// GET /supply/can-receive/:address: whether an address may take custody (logistics or
  /// partner society), so the hand over form can check before the user signs.
  router.get("/can-receive/:address", async (req, res, next) => {
    const address = req.params.address;
    if (!isAddress(address)) return void sendJson(res, 400, { error: "not an address" });
    try {
      const [logistics, partner] = await Promise.all(
        [ROLE_IDS.logistics, ROLE_IDS.partnerSociety].map((role) =>
          publicClient.readContract({ address: deployment.roles, abi: rolesAbi, functionName: "hasRole", args: [role, address as Address] }),
        ),
      );
      sendJson(res, 200, { address, canReceive: logistics || partner, roles: { logistics, partnerSociety: partner } });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
