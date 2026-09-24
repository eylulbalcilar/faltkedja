// Assembles the Express app from its parts. Kept separate from index.ts so tests can
// build an app against a local chain without starting a listener from the command line.
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import type { IdentityProvider } from "@faltkedja/identity";
import { CashIndex } from "./cash/index.js";
import type { Clients } from "./chain.js";
import type { Config } from "./config.js";
import { Footprint } from "./footprint.js";
import { createRelayer } from "./forwarder.js";
import { sendJson } from "./json.js";
import { MessageIndex } from "./messages/index.js";
import { SupplyIndex } from "./supply/index.js";
import { WhiteFlagIndex } from "./whiteflag/index.js";
import { cashRoutes } from "./routes/cash.js";
import { footprintRoutes } from "./routes/footprint.js";
import { messageRoutes } from "./routes/messages.js";
import { relayRoutes } from "./routes/relay.js";
import { supplyRoutes } from "./routes/supply.js";
import { statusRoutes } from "./routes/status.js";
import { verifyRoutes } from "./routes/verify.js";
import { whiteFlagRoutes } from "./routes/whiteflag.js";

/// `identity` is the provider that keeps recipient records off-chain (Neuro vault or the mock).
export function createApp(config: Config, clients: Clients, identity: IdentityProvider): Express {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  const footprint = new Footprint(config.footprintFile);
  const relayer = createRelayer(clients, config.deployment, footprint);

  /// GET /health: liveness plus which chain and relayer wallet this instance uses.
  app.get("/health", (_req, res) => {
    sendJson(res, 200, {
      ok: true,
      chainId: config.chainId,
      relayer: clients.account.address,
      forwarder: config.deployment.forwarder,
    });
  });

  app.use("/relay", relayRoutes(relayer));
  app.use("/verify", verifyRoutes(clients.publicClient, config.deployment));
  app.use("/footprint", footprintRoutes(footprint));
  app.use("/status", statusRoutes(config, clients, identity));
  app.use("/messages", messageRoutes(clients.publicClient, config.deployment, new MessageIndex(config.messageIndexFile)));
  app.use("/cash", cashRoutes(clients.publicClient, config.deployment, new CashIndex(config.cashIndexFile), identity));
  app.use("/supply", supplyRoutes(clients.publicClient, config.deployment, new SupplyIndex(config.supplyIndexFile)));
  app.use("/whiteflag", whiteFlagRoutes(clients.publicClient, config.deployment, new WhiteFlagIndex(config.whiteFlagIndexFile), identity));

  /// Last resort: anything a route did not handle becomes a 500 with a short message,
  /// never a stack trace to the client.
  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = error instanceof Error ? error.message : "unknown error";
    console.error("unhandled error:", message);
    sendJson(res, 500, { error: "internal error" });
  });

  return app;
}
