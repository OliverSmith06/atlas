import { createHmac, timingSafeEqual } from "node:crypto";
import type { UpSingle, UpWebhookEventResource } from "./types";
import type { WebhookEvent } from "./domain";

/**
 * Up signs each webhook delivery with HMAC-SHA256 over the raw (unparsed) request
 * body, using the secretKey returned once by createWebhook(). Must be checked
 * against the raw bytes, not a re-serialized JSON.parse(body) — re-serialization
 * can change byte-for-byte formatting and break the signature.
 */
export function verifyWebhookSignature(
  rawBody: Buffer,
  signatureHeader: string | string[] | undefined,
  secretKey: string
): boolean {
  if (typeof signatureHeader !== "string" || signatureHeader.length === 0) {
    return false;
  }

  const expected = createHmac("sha256", secretKey).update(rawBody).digest("hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  const actualBuffer = Buffer.from(signatureHeader, "hex");

  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, actualBuffer);
}

export function parseWebhookEvent(rawBody: Buffer): WebhookEvent {
  const { data } = JSON.parse(rawBody.toString("utf8")) as UpSingle<UpWebhookEventResource>;

  return {
    id: data.id,
    eventType: data.attributes.eventType,
    webhookId: data.relationships.webhook.data.id,
    transactionId: data.relationships.transaction?.data?.id ?? null,
    createdAt: data.attributes.createdAt,
  };
}
