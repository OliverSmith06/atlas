import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.join(__dirname, ".env") });

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required env var "${name}" for the Up Bank integration (see src/integrations/up-bank/.env.example)`
    );
  }
  return value;
}

export const upBankEnv = {
  apiToken: required("UP_BANK_API_TOKEN"),
  baseUrl: process.env.UP_BANK_BASE_URL ?? "https://api.up.com.au/api/v1",
  // Only known after createWebhook() has been called once; needed to verify incoming events.
  webhookSecret: process.env.UP_BANK_WEBHOOK_SECRET,
};
