export interface Account {
  id: string;
  displayName: string;
  accountType: "SAVER" | "TRANSACTIONAL" | "HOME_LOAN";
  balance: { currencyCode: string; value: number };
}

export interface Transaction {
  id: string;
  accountId: string;
  status: "HELD" | "SETTLED";
  description: string;
  message: string | null;
  amount: { currencyCode: string; value: number };
  settledAt: string | null;
  createdAt: string;
}

export interface Webhook {
  id: string;
  url: string;
  description: string | null;
  /** Only present in the response to createWebhook — store it, it isn't retrievable again. */
  secretKey: string;
  createdAt: string;
}

export type WebhookEventType =
  | "TRANSACTION_CREATED"
  | "TRANSACTION_SETTLED"
  | "TRANSACTION_DELETED"
  | "PING";

export interface WebhookEvent {
  id: string;
  eventType: WebhookEventType;
  webhookId: string;
  transactionId: string | null;
  createdAt: string;
}
