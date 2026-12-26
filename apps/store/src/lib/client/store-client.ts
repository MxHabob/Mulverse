import type { App, Category } from "@mulverse/catalog";
import type {
  CurrencyPriceMatrix,
  StoreDisplayCurrency,
  StoreDisplayFxRates,
} from "#lib/currency-helpers.js";

export type StoreCatalogApiResponse = {
  apps: App[];
  categories: Category[];
  currency: StoreDisplayCurrency;
  fxRates: StoreDisplayFxRates;
  currencyMatrix: CurrencyPriceMatrix;
  isCatalogUnavailable: boolean;
  syncedAt: string | null;
  suppliersSynced: number;
  suppliersConfigured: number;
  isCompleteSync: boolean;
};

export type SignedOrderLinkRequest = {
  app: string;
  offer: string;
  qty: number;
  currency: StoreDisplayCurrency | string;
  dispatch?: boolean;
  walletLabel?: string;
  expectedTerms?: string;
};

export type SignedOrderLinkResponse = {
  orderId: string;
  telegramDispatched: boolean;
  signedPath: string;
  url: string;
};

export type StoreClientOptions = {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
};

const CLIENT_CATALOG_TTL_MS = 2 * 60_000;

/**
 * Unified browser-side HTTP client for all Mulverse Store endpoints.
 * Components should use `storeClient` instead of raw inline `fetch()` calls.
 */
export function createStoreClient(options: StoreClientOptions = {}) {
  const baseUrl = options.baseUrl?.replace(/\/+$/, "") ?? "";
  const fetchFn =
    options.fetchImpl ??
    ((...args: Parameters<typeof fetch>) => globalThis.fetch(...args));
  const catalogCache = new Map<
    string,
    { data: StoreCatalogApiResponse; fetchedAt: number }
  >();

  async function requestJson<TResponse>(
    path: string,
    init: {
      method?: "GET" | "POST";
      body?: unknown;
      signal?: AbortSignal;
      cache?: RequestCache;
    } = {},
  ): Promise<TResponse | null> {
    const response = await fetchFn(`${baseUrl}${path}`, {
      method: init.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(init.body !== undefined
          ? { "content-type": "application/json" }
          : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: init.signal,
      cache: init.cache,
    });
    if (!response.ok) return null;
    return (await response.json()) as TResponse;
  }

  return {
    async getCatalog(
      currency: StoreDisplayCurrency,
      requestOptions: { signal?: AbortSignal; bypassCache?: boolean } = {},
    ): Promise<StoreCatalogApiResponse | null> {
      const key = currency.toUpperCase();
      if (!requestOptions.bypassCache) {
        const cached = catalogCache.get(key);
        if (cached && Date.now() - cached.fetchedAt <= CLIENT_CATALOG_TTL_MS) {
          return cached.data;
        }
      }
      const data = await requestJson<StoreCatalogApiResponse>(
        `/api/catalog?currency=${encodeURIComponent(key)}`,
        {
          signal: requestOptions.signal,
          cache: requestOptions.bypassCache ? "no-store" : "default",
        },
      );
      if (data && !data.isCatalogUnavailable && data.isCompleteSync) {
        catalogCache.set(key, { data, fetchedAt: Date.now() });
      } else {
        catalogCache.delete(key);
      }
      return data;
    },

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
