// Exposes the recorded gas and fees so the admin dashboard can show the counter live.
import { Router } from "express";
import type { Footprint } from "../footprint.js";
import { sendJson } from "../json.js";

export function footprintRoutes(footprint: Footprint): Router {
  const router = Router();

  /// GET /footprint: totals and the per-transaction list since the relayer started.
  router.get("/", (_req, res) => {
    sendJson(res, 200, { totals: footprint.totals(), entries: footprint.list() });
  });

  return router;
}
