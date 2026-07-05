import { upBankEnv } from "./env";
import type { UpErrorResponse } from "./types";

export class UpBankApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly detail: string
  ) {
    super(`Up Bank API error (${status}): ${detail}`);
  }
}

export interface UpRequestOptions {
  method?: "GET" | "POST" | "DELETE" | "PATCH";
  body?: unknown;
}

/** Low-level, unauthenticated-shape-agnostic caller for the raw Up Bank REST API. */
export async function upRequest<T>(
  requestPath: string,
  params?: Record<string, string | number | undefined>,
  options?: UpRequestOptions
): Promise<T> {
  const url = new URL(upBankEnv.baseUrl + requestPath);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }

  const response = await fetch(url, {
    method: options?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${upBankEnv.apiToken}`,
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
    },
    body: options?.body ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as UpErrorResponse | null;
    const detail = body?.errors?.[0]?.detail ?? response.statusText;
    throw new UpBankApiError(response.status, detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
