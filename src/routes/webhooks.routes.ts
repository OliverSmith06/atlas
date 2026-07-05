import { Router } from "express";
import {
  getConfiguredWebhookSecret,
  getTransaction,
  parseWebhookEvent,
  verifyWebhookSignature,
} from "../integrations/up-bank";
import { process } from "../services/transactions-processor";

export const webhooksRouter = Router();

webhooksRouter.post("/up-bank", async (req, res) => {
  const secret = getConfiguredWebhookSecret();
  if (!secret) {
    console.error("UP_BANK_WEBHOOK_SECRET is not configured — rejecting webhook delivery");
    res.status(500).end();
    return;
  }

  const signature = req.header("X-Up-Authenticity-Signature");
  if (!verifyWebhookSignature(req.rawBody, signature, secret)) {
    res.status(401).json({ error: "Invalid webhook signature" });
    return;
  }

  const event = parseWebhookEvent(req.rawBody);

  // Ping events are sent when the webhook is created (and can be sent manually
  // from the Up dashboard) purely to confirm the endpoint is reachable and signing
  // correctly — there's nothing else to do with them.
  if (event.eventType === "PING") {
    res.status(200).end();
    return;
  }

  // Must await processing before responding — on Vercel's Node.js runtime the
  // function's execution can be frozen as soon as the response is sent, so any
  // work fired off after res.end() isn't guaranteed to actually complete.
  if (event.transactionId) {
    try {
      const transaction = await getTransaction(event.transactionId);
      await process(transaction);
    } catch (error) {
      console.error(`[up-bank webhook] failed to process transaction ${event.transactionId}`, error);
    }
  }

  res.status(200).end();
});
