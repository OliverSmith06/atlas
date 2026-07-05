import { upBankEnv } from "./env";
import { upRequest } from "./client";
import type { Account, Transaction, Webhook } from "./domain";
import type {
  UpAccountResource,
  UpPage,
  UpSingle,
  UpTransactionResource,
  UpWebhookResource,
} from "./types";

export type { Account, Transaction, Webhook, WebhookEvent } from "./domain";
export { UpBankApiError } from "./client";
export { verifyWebhookSignature, parseWebhookEvent } from "./webhook";

function toAccount(resource: UpAccountResource): Account {
  return {
    id: resource.id,
    displayName: resource.attributes.displayName,
    accountType: resource.attributes.accountType,
    balance: {
      currencyCode: resource.attributes.balance.currencyCode,
      value: Number(resource.attributes.balance.value),
    },
  };
}

function toTransaction(resource: UpTransactionResource): Transaction {
  return {
    id: resource.id,
    accountId: resource.relationships.account.data.id,
    status: resource.attributes.status,
    description: resource.attributes.description,
    message: resource.attributes.message,
    amount: {
      currencyCode: resource.attributes.amount.currencyCode,
      value: Number(resource.attributes.amount.value),
    },
    settledAt: resource.attributes.settledAt,
    createdAt: resource.attributes.createdAt,
  };
}

export async function listAccounts(): Promise<Account[]> {
  const page = await upRequest<UpPage<UpAccountResource>>("/accounts");
  return page.data.map(toAccount);
}

export async function getAccount(accountId: string): Promise<Account> {
  const single = await upRequest<UpSingle<UpAccountResource>>(`/accounts/${accountId}`);
  return toAccount(single.data);
}

export interface ListTransactionsOptions {
  accountId?: string;
  since?: string;
  until?: string;
  pageSize?: number;
}

export async function listTransactions(
  options: ListTransactionsOptions = {}
): Promise<Transaction[]> {
  const basePath = options.accountId
    ? `/accounts/${options.accountId}/transactions`
    : "/transactions";

  const page = await upRequest<UpPage<UpTransactionResource>>(basePath, {
    "filter[since]": options.since,
    "filter[until]": options.until,
    "page[size]": options.pageSize,
  });

  return page.data.map(toTransaction);
}

export async function getTransaction(transactionId: string): Promise<Transaction> {
  const single = await upRequest<UpSingle<UpTransactionResource>>(
    `/transactions/${transactionId}`
  );
  return toTransaction(single.data);
}

/** Verifies the API token is valid and Up Bank is reachable. */
export async function pingUpBank(): Promise<boolean> {
  await upRequest("/util/ping");
  return true;
}

function toWebhook(resource: UpWebhookResource): Webhook {
  return {
    id: resource.id,
    url: resource.attributes.url,
    description: resource.attributes.description,
    secretKey: resource.attributes.secretKey,
    createdAt: resource.attributes.createdAt,
  };
}

/**
 * Registers a webhook with Up Bank. The returned secretKey is shown only this
 * once — save it as UP_BANK_WEBHOOK_SECRET so incoming events can be verified.
 */
export async function createWebhook(url: string, description?: string): Promise<Webhook> {
  const single = await upRequest<UpSingle<UpWebhookResource>>("/webhooks", undefined, {
    method: "POST",
    body: { data: { attributes: { url, description: description ?? null } } },
  });
  return toWebhook(single.data);
}

/** The secret configured for verifying incoming webhook deliveries, if set. */
export function getConfiguredWebhookSecret(): string | undefined {
  return upBankEnv.webhookSecret;
}
