import type { Catalog } from "@mulverse/catalog";
import { brandCategories } from "@mulverse/catalog/brands";
import {
  resolveStorePricingConfig,
  STORE_DISPLAY_FX_DEFAULTS,
} from "#lib/config/pricing-config.js";
import type {
  CurrencyPriceMatrix,
  StoreDisplayFxRates,
} from "#lib/currency-helpers.js";
import { loadLocalApprovedStoreCatalog } from "#lib/server/local-approved-catalog.js";
import {
  clearPlatformCatalogCache,
  fetchPublishedPlatformCatalog,
  type PlatformCatalogFetchResult,
} from "#lib/server/platform-catalog.js";

export type StoreCatalogSource = "platform-api" | "curated-snapshot" | "preview" | "unavailable";

export type ResolvedStoreCatalog = {
  catalog: Catalog;
  source: StoreCatalogSource;
  isPreviewMode: boolean;
  allowSampleOrders: boolean;
  isCatalogUnavailable: boolean;
  snapshotVersion?: number;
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
 * Centralizes all catalog data fetching (remote Public Catalog API + curated local/bundled snapshots)
 * with consistent caching, single-flight deduplication, currency resolution, and fail-closed production guards.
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

    loadCuratedSnapshot(options: {
      env?: Record<string, string | undefined>;
      displayCurrency?: string;
    }) {
      return loadLocalApprovedStoreCatalog(options);
    },

    clearCache(): void {
      clearPlatformCatalogCache();
    },

    async resolveActiveCatalog(
      options: StoreCatalogRequestOptions,
    ): Promise<ResolvedStoreCatalog> {
      const env = options.env ?? process.env;
      const pricingConfig = resolveStorePricingConfig(env, {
        headers: options.headers,
        preferredCurrency: options.preferredCurrency,
      });

      const apiBaseUrl = env.MULVERSE_PLATFORM_API_URL?.trim();
      if (apiBaseUrl) {
        const published = await fetchPublishedPlatformCatalog({
          apiBaseUrl,
          fetchImpl: options.fetchImpl,
          bypassCache: options.bypassCatalogCache,
        });

        if (published.status === "published") {
          return {
            catalog: published.catalog,
            source: "platform-api",
            isPreviewMode: false,
            allowSampleOrders: false,
            isCatalogUnavailable: false,
            snapshotVersion: published.snapshotVersion,
            visitorCurrency: pricingConfig.displayCurrency,
            visitorCountry: pricingConfig.visitorCountry,
            fxRates: published.fxRates ?? STORE_DISPLAY_FX_DEFAULTS,
            currencyMatrix: published.currencyMatrix ?? {},
          };
        }
      }

      const hasExplicitCuratedSnapshot =
        Boolean(env.MULVERSE_LOCAL_APPROVED_CATALOG_PATH?.trim()) ||
        env.MULVERSE_USE_CURATED_SNAPSHOT?.trim().toLowerCase() === "true";

      if (hasExplicitCuratedSnapshot) {
        const localApproved = loadLocalApprovedStoreCatalog({
          env,
          displayCurrency: pricingConfig.displayCurrency,
        });
        if (localApproved) {
          return {
            catalog: localApproved.catalog,
            source: "curated-snapshot",
            isPreviewMode: false,
            allowSampleOrders: false,
            isCatalogUnavailable: false,
            snapshotVersion: localApproved.snapshotVersion ?? undefined,
            visitorCurrency: pricingConfig.displayCurrency,
            visitorCountry: pricingConfig.visitorCountry,
            fxRates: localApproved.fxRates,
            currencyMatrix: localApproved.currencyMatrix,
          };
        }
      }

      const fallback = options.fallbackPreviewResolver();
      if (fallback.isPreviewMode) {
        const localApproved = loadLocalApprovedStoreCatalog({
          env,
          displayCurrency: pricingConfig.displayCurrency,
        });
        return {
          ...fallback,
          catalog: localApproved?.catalog ?? fallback.catalog,
          source: "preview",
          snapshotVersion: localApproved?.snapshotVersion ?? undefined,
          isCatalogUnavailable: false,
          visitorCurrency: pricingConfig.displayCurrency,
          visitorCountry: pricingConfig.visitorCountry,
          fxRates: localApproved?.fxRates ?? STORE_DISPLAY_FX_DEFAULTS,
          currencyMatrix: localApproved?.currencyMatrix ?? {},
        };
      }

      return {
        catalog: { categories: brandCategories, apps: [], isDemo: false },
        source: "unavailable",
        isPreviewMode: false,
        allowSampleOrders: false,
        isCatalogUnavailable: true,
        visitorCurrency: pricingConfig.displayCurrency,
        visitorCountry: pricingConfig.visitorCountry,
        fxRates: STORE_DISPLAY_FX_DEFAULTS,
        currencyMatrix: {},
      };
    },
  };
}

export const storeCatalogClient = createStoreCatalogClient();
