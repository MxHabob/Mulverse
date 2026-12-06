import type { StoreDisplayCurrency } from "#lib/currency-helpers.js";

export type SignedOrderLinkRequest = {
  app: string;
  offer: string;
  qty: number;
  currency: StoreDisplayCurrency | string;
};

export type SignedOrderLinkResponse = {
  signedPath: string;
  url: string;
};

export type StoreClientOptions = {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
};

/**
 * Unified browser-side HTTP client for all Mulverse Store endpoints.
 * Components should use `storeClient` instead of raw inline `fetch()` calls.
 */
export function createStoreClient(options: StoreClientOptions = {}) {
  const baseUrl = options.baseUrl?.replace(/\/+$/, "") ?? "";
  const fetchFn = options.fetchImpl ?? ((...args: Parameters<typeof fetch>) => globalThis.fetch(...args));

  async function requestJson<TResponse>(
    path: string,
    init: {
      method?: "GET" | "POST";
      body?: unknown;
      signal?: AbortSignal;
    } = {},
  ): Promise<TResponse | null> {
    const response = await fetchFn(`${baseUrl}${path}`, {
      method: init.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(init.body !== undefined ? { "content-type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: init.signal,
    });
    if (!response.ok) return null;
    return (await response.json()) as TResponse;
  }

  return {
    createSignedOrderLink(
      payload: SignedOrderLinkRequest,
      requestOptions: { signal?: AbortSignal } = {},
    ): Promise<SignedOrderLinkResponse | null> {
      return requestJson<SignedOrderLinkResponse>("/api/order-link", {
        method: "POST",
        body: payload,
        signal: requestOptions.signal,
      });
    },
  };
}

export const storeClient = createStoreClient();
