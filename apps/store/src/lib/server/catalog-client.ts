import type { Catalog } from "@mulverse/catalog";
import { brandCategories } from "@mulverse/catalog/brands";
import {
  resolveDisplayFxRates,
  resolveStorePricingConfig,
} from "#lib/config/pricing-config.js";
import type {
  CurrencyPriceMatrix,
  StoreDisplayFxRates,
} from "#lib/currency-helpers.js";
import {
  clearPlatformCatalogCache,
  fetchPublishedPlatformCatalog,
  type PlatformCatalogFetchResult,
} from "#lib/server/platform-catalog.js";
import { getServerEnv } from "#lib/server/server-env.js";
import {
  clearLiveSupplierCache,
  getLiveSyncedStoreCatalog,
  hasConfiguredSuppliers,
  type SupplierSyncHealthEntry,
} from "#lib/server/suppliers/live-sync.js";

export type StoreCatalogSource =
  | "live-suppliers"
  | "platform-api"
  | "preview"
  | "unavailable";

export type ResolvedStoreCatalog = {
  catalog: Catalog;
  source: StoreCatalogSource;
  isPreviewMode: boolean;
  allowSampleOrders: boolean;
  isCatalogUnavailable: boolean;
  snapshotVersion?: number;
  syncedAt?: string;
  suppliersSynced?: number;
  suppliersConfigured?: number;
  isCompleteSync?: boolean;
  supplierHealth?: readonly SupplierSyncHealthEntry[];
  visitorCurrency: string;
  visitorCountry?: string;
  fxRates: StoreDisplayFxRates;
  currencyMatrix: CurrencyPriceMatrix;
};

export type StoreCatalogRequestOptions = {
  hostname?: string;
  env?: Record<string, string | undefined>;
  isDev?: boolean;
  headers?: Pick<Headers, "get">;
  preferredCurrency?: string;
  fetchImpl?: typeof fetch;
  bypassCatalogCache?: boolean;
  fallbackPreviewResolver: () => {
    catalog: Catalog;
    isPreviewMode: boolean;
    allowSampleOrders: boolean;
  };
};

/**
 * Unified server-side Store Catalog Client.
 * Centralizes live supplier syncing (direct read-only multi-supplier fan-out with SWR + single-flight cache),
 * optional remote Public Catalog API fallback, visitor currency resolution, and fail-closed production guards.
 * Zero dependency on static `approved-catalog.json` files.
 */
export function createStoreCatalogClient() {
  return {
    fetchPublished(options: {
      apiBaseUrl?: string;
      fetchImpl?: typeof fetch;
      bypassCache?: boolean;
      timeoutMs?: number;
    }): Promise<PlatformCatalogFetchResult> {
      return fetchPublishedPlatformCatalog(options);
    },

    clearCache(): void {
      clearLiveSupplierCache();
      clearPlatformCatalogCache();
    },

    async resolveActiveCatalog(
      options: StoreCatalogRequestOptions,
    ): Promise<ResolvedStoreCatalog> {
      const env = options.env ?? getServerEnv();
      const pricingConfig = resolveStorePricingConfig(env, {
        headers: options.headers,
        preferredCurrency: options.preferredCurrency,
      });

      // Priority 1: Direct live read-only sync from configured supplier APIs
      const health: Pick<
        ResolvedStoreCatalog,
        | "syncedAt"
        | "suppliersSynced"
        | "suppliersConfigured"
        | "isCompleteSync"
        | "supplierHealth"
      > = {};
      if (hasConfiguredSuppliers(env)) {
        const liveSynced = await getLiveSyncedStoreCatalog({
          env,
          displayCurrency: pricingConfig.displayCurrency,
          fetchImpl: options.fetchImpl,
          bypassCache: options.bypassCatalogCache,
        });
        if (liveSynced) {
          const hasOffers = liveSynced.catalog.apps.some(
            (app) => app.subscriptions.length > 0,
          );
          health.syncedAt = liveSynced.syncedAt;
          health.suppliersSynced = liveSynced.suppliersSynced;
          health.suppliersConfigured = liveSynced.suppliersConfigured;
          health.isCompleteSync = liveSynced.isCompleteSync && hasOffers;
          health.supplierHealth = liveSynced.supplierHealth;
          if (hasOffers) {
            return {
              catalog: liveSynced.catalog,
              source: "live-suppliers",
              isPreviewMode: false,
              allowSampleOrders: false,
              isCatalogUnavailable: false,
              ...health,
              visitorCurrency: pricingConfig.displayCurrency,
              visitorCountry: pricingConfig.visitorCountry,
              fxRates: liveSynced.fxRates,
              currencyMatrix: liveSynced.currencyMatrix,
            };
          }
        }
      }

      // Priority 2: Optional external Public Catalog API (when configured)
      const apiBaseUrl = env.MULVERSE_PLATFORM_API_URL?.trim();
      // An explicit withdrawal or access denial must not revive an older published snapshot.
      const withdrawn = health.supplierHealth?.some(({ status }) =>
        ["empty", "http_401", "http_403"].includes(status),
      );
      if (apiBaseUrl && !withdrawn) {
        const published = await fetchPublishedPlatformCatalog({
          apiBaseUrl,
          fetchImpl: options.fetchImpl,
          bypassCache: options.bypassCatalogCache,
        });

        if (published.status === "published") {
          return {
            catalog: published.catalog,
            ...health,
            source: "platform-api",
            isPreviewMode: false,
            allowSampleOrders: false,
            isCatalogUnavailable: false,
            snapshotVersion: published.snapshotVersion,
            visitorCurrency: pricingConfig.displayCurrency,
            visitorCountry: pricingConfig.visitorCountry,
            fxRates:
              env.MULVERSE_DISPLAY_USD_TO_YER_RATE ||
              env.MULVERSE_USD_TO_YER_RATE ||
              env.MULVERSE_SAR_TO_YER_RATE
                ? resolveDisplayFxRates(env)
                : (published.fxRates ?? resolveDisplayFxRates(env)),
            currencyMatrix: published.currencyMatrix ?? {},
          };
        }
      }

      // Priority 3: Local loopback brand preview (dev only without supplier keys)
      const fallback = options.fallbackPreviewResolver();
      if (fallback.isPreviewMode && !health.suppliersConfigured) {
        return {
          ...fallback,
          ...health,
          source: "preview",
          isCatalogUnavailable: false,
          visitorCurrency: pricingConfig.displayCurrency,
          visitorCountry: pricingConfig.visitorCountry,
          fxRates: resolveDisplayFxRates(env),
          currencyMatrix: {},
        };
      }

      // Fail closed in production when no live supplier keys or API returned products
      return {
        catalog: { categories: brandCategories, apps: [], isDemo: false },
        ...health,
        isCompleteSync: false,
        source: "unavailable",
        isPreviewMode: false,
        allowSampleOrders: false,
        isCatalogUnavailable: true,
        visitorCurrency: pricingConfig.displayCurrency,
        visitorCountry: pricingConfig.visitorCountry,
        fxRates: resolveDisplayFxRates(env),
        currencyMatrix: {},
      };
    },
  };
}

export const storeCatalogClient = createStoreCatalogClient();
