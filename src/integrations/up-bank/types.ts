export interface UpMoney {
  currencyCode: string;
  value: string;
  valueInBaseUnits: number;
}

export interface UpAccountResource {
  type: "accounts";
  id: string;
  attributes: {
    displayName: string;
    accountType: "SAVER" | "TRANSACTIONAL" | "HOME_LOAN";
    ownershipType: "INDIVIDUAL" | "JOINT";
    balance: UpMoney;
    createdAt: string;
  };
}

export interface UpTransactionResource {
  type: "transactions";
  id: string;
  attributes: {
    status: "HELD" | "SETTLED";
    rawText: string | null;
    description: string;
    message: string | null;
    amount: UpMoney;
    foreignAmount: UpMoney | null;
    settledAt: string | null;
    createdAt: string;
  };
  relationships: {
    account: { data: { type: "accounts"; id: string } };
    category: { data: { type: "categories"; id: string } | null };
  };
}

export interface UpPage<T> {
  data: T[];
  links: {
    prev: string | null;
    next: string | null;
  };
}

export interface UpSingle<T> {
  data: T;
}

export interface UpWebhookResource {
  type: "webhooks";
  id: string;
  attributes: {
    url: string;
    description: string | null;
    secretKey: string;
    createdAt: string;
  };
}

export type UpWebhookEventType =
  | "TRANSACTION_CREATED"
  | "TRANSACTION_SETTLED"
  | "TRANSACTION_DELETED"
  | "PING";

export interface UpWebhookEventResource {
  type: "webhook-events";
  id: string;
  attributes: {
    eventType: UpWebhookEventType;
    createdAt: string;
  };
  relationships: {
    webhook: { data: { type: "webhooks"; id: string } };
    // Absent entirely on PING events — only present for TRANSACTION_* events.
    transaction?: { data: { type: "transactions"; id: string } | null };
  };
}

export interface UpErrorResponse {
  errors: Array<{
    status: string;
    title: string;
    detail: string;
  }>;
}
