import { Router } from "express";
import {
  getConfiguredWebhookSecret,
  getTransaction,
  parseWebhookEvent,
  verifyWebhookSignature,
} from "../integrations/up-bank";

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

  // Acknowledge immediately: Up expects a fast 2xx and will retry/eventually
  // disable the webhook if deliveries consistently time out or error.
  res.status(200).end();

  if (event.transactionId) {
    try {
      const transaction = await getTransaction(event.transactionId);
      console.log(`[up-bank webhook] ${event.eventType}`, transaction);
      // TODO: hand off `transaction` to the transactions processor.
    } catch (error) {
      console.error(`[up-bank webhook] failed to fetch transaction ${event.transactionId}`, error);
    }
  }
});
