import express from "express";
import { accountsRouter } from "./routes/accounts.routes";
import { transactionsRouter } from "./routes/transactions.routes";
import { webhooksRouter } from "./routes/webhooks.routes";

export function createApp() {
  const app = express();

  // Signature verification needs the exact raw bytes Up signed, so we stash them
  // on the request alongside the parsed body rather than re-serializing later.
  app.use(
    express.json({
      verify: (req, _res, buf) => {
        (req as express.Request).rawBody = buf;
      },
    })
  );

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/accounts", accountsRouter);
  app.use("/transactions", transactionsRouter);
  app.use("/webhooks", webhooksRouter);

  return app;
}
