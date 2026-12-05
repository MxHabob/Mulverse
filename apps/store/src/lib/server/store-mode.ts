import type { Catalog } from "@mulverse/catalog";
import { brandAssets, brandCategories } from "@mulverse/catalog/brands";
import {
  resolveStorePricingConfig,
  STORE_DISPLAY_FX_DEFAULTS,
} from "#lib/config/pricing-config.js";
import { STORE_CANONICAL_ORIGIN } from "#lib/config/site-config.js";
import type {
  CurrencyPriceMatrix,
  StoreDisplayFxRates,
} from "#lib/currency-helpers.js";
import { loadLocalApprovedStoreCatalog } from "#lib/server/local-approved-catalog.js";
import { fetchPublishedPlatformCatalog } from "#lib/server/platform-catalog.js";

/**
 * Brand-only catalog (verified logos & brand metadata with zero static subscriptions).
 * Used when no live API key is configured or as an empty fallback.
 */
const brandOnlyCatalog: Catalog = {
  categories: brandCategories,
  apps: brandAssets.map((brand) => ({
    ...brand,
    assets: { logoSvg: brand.logoSvg },
    subscriptions: [],
  })),
  isDemo: false,
};

export type StoreRuntimeEnv = Record<string, string | undefined>;

export type StoreModeOptions = {
  hostname?: string;
  env?: StoreRuntimeEnv;
  isDev?: boolean;
  headers?: Pick<Headers, "get">;
  preferredCurrency?: string;
  fetchImpl?: typeof fetch;
  bypassCatalogCache?: boolean;
};

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export function isLoopbackHostname(hostname?: string): boolean {
  if (!hostname) return false;
  return LOOPBACK_HOSTS.has(hostname.trim().toLowerCase());
}

/**
 * Returns true strictly in deployed commercial production environments.
 * Controls SEO indexing and guarantees zero preview/sample data in live production.
 */
export function isCommercialProductionEnvironment(
  env: StoreRuntimeEnv = process.env,
): boolean {
  return (
    env.VERCEL_ENV === "production" ||
    env.MULVERSE_STORE_MODE === "production"
  );
}

/**
 * Returns true for any public or built deployment (Vercel production/preview,
 * Node production servers, CI, or non-loopback hosts).
 * Sample/default plans must never be sold in public environments by default.
 */
export function isPublicEnvironment(options: StoreModeOptions = {}): boolean {
  const env = options.env ?? process.env;
  const isDev = options.isDev ?? Boolean(import.meta.env?.DEV);

  if (isCommercialProductionEnvironment(env)) return true;
  if (Boolean(env.VERCEL) || Boolean(env.VERCEL_ENV) || Boolean(env.CI)) {
    return true;
  }
  if (!isDev || env.NODE_ENV === "production") {
    return true;
  }
  if (options.hostname && !isLoopbackHostname(options.hostname)) {
    return true;
  }
  return false;
}

export function getStoreSiteOrigin(
  requestOrigin?: string,
  env: StoreRuntimeEnv = process.env,
): string {
  const configured = env.PUBLIC_STORE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  if (isCommercialProductionEnvironment(env)) return STORE_CANONICAL_ORIGIN;
  return requestOrigin?.replace(/\/+$/, "") || STORE_CANONICAL_ORIGIN;
}

/**
 * Resolves the active store catalog and whether sample YER preview plans
 * are allowed for local-only testing. Public environments default strictly
 * to `starterCatalog` with `allowSampleOrders: false`.
 */
export function getActiveStoreCatalog(options: StoreModeOptions = {}): {
  catalog: Catalog;
  isPreviewMode: boolean;
  allowSampleOrders: boolean;
} {
  const env = options.env ?? process.env;

  if (isCommercialProductionEnvironment(env)) {
    return {
      catalog: brandOnlyCatalog,
      isPreviewMode: false,
      allowSampleOrders: false,
    };
  }

  const publicEnv = isPublicEnvironment(options);
  if (!publicEnv && env.MULVERSE_STORE_MODE !== "commercial") {
    return {
      catalog: brandOnlyCatalog,
      isPreviewMode: true,
      allowSampleOrders: env.MULVERSE_ALLOW_SAMPLE_ORDERS !== "false",
    };
  }

  if (env.MULVERSE_STORE_MODE === "preview") {
    return {
      catalog: brandOnlyCatalog,
      isPreviewMode: true,
      allowSampleOrders: false,
    };
  }

  return {
    catalog: brandOnlyCatalog,
    isPreviewMode: false,
    allowSampleOrders: false,
  };
}

/**
 * Async store catalog resolver:
 * Fetches ONLY explicitly approved published catalog snapshots from
 * `GET ${MULVERSE_PLATFORM_API_URL}/api/v1/public/store/catalog`.
 * Unapproved drafts and raw live supplier feeds are never exposed to customers.
 * Public/commercial storefronts fail closed to `isCatalogUnavailable: true`
 * whenever no approved snapshot is published or the Platform API is unreachable.
 */
export async function resolveActiveStoreCatalog(
  options: StoreModeOptions = {},
): Promise<{
  catalog: Catalog;
  isPreviewMode: boolean;
  allowSampleOrders: boolean;
  isCatalogUnavailable: boolean;
  snapshotVersion?: number;
  visitorCurrency: string;
  visitorCountry?: string;
  fxRates: StoreDisplayFxRates;
  currencyMatrix: CurrencyPriceMatrix;
}> {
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

  const fallback = getActiveStoreCatalog(options);
  if (fallback.isPreviewMode) {
    const localApproved = loadLocalApprovedStoreCatalog({
      env,
      displayCurrency: pricingConfig.displayCurrency,
    });
    return {
      ...fallback,
      catalog: localApproved?.catalog ?? fallback.catalog,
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
    isPreviewMode: false,
    allowSampleOrders: false,
    isCatalogUnavailable: true,
    visitorCurrency: pricingConfig.displayCurrency,
    visitorCountry: pricingConfig.visitorCountry,
    fxRates: STORE_DISPLAY_FX_DEFAULTS,
    currencyMatrix: {},
  };
}
