// Read-only footprint routes for the environmental counter.
import { Router } from "express";
import { ASSUMPTIONS, estimate } from "../estimate.js";
import type { Footprint } from "../footprint.js";
import { sendJson } from "../json.js";

export function footprintRoutes(footprint: Footprint): Router {
  const router = Router();

  /// GET /footprint: totals, per-module totals, the energy estimate with its
  /// assumptions, and the most recent transactions (newest first, at most 50).
  router.get("/", (_req, res) => {
    const entries = footprint.list();
    sendJson(res, 200, {
      totals: footprint.totals(),
      byModule: footprint.byModule(),
      estimate: estimate(entries),
      assumptions: ASSUMPTIONS,
      scannedToBlock: footprint.getScannedToBlock(),
      entries: entries.slice(-50).reverse(),
    });
  });

  return router;
}
