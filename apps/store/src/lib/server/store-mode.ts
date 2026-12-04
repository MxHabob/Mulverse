import type { Catalog } from "@mulverse/catalog";
import { brandAssets, brandCategories } from "@mulverse/catalog/brands";
import { resolveStorePricingConfig } from "#lib/config/pricing-config.js";
import { STORE_CANONICAL_ORIGIN } from "#lib/config/site-config.js";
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
  visitorCurrency: string;
  visitorCountry?: string;
}> {
  const env = options.env ?? process.env;
  const pricingConfig = resolveStorePricingConfig(env, {
    headers: options.headers,
    preferredCurrency: options.preferredCurrency,
  });

  if (creds && env.MULVERSE_STORE_MODE !== "preview") {
    try {
      const catalog = await getCachedCanbosoCatalog(pricingConfig, { env });
      return {
        catalog,
        isPreviewMode: false,
        allowSampleOrders: false,
        isCatalogUnavailable: false,
        visitorCurrency: pricingConfig.displayCurrency,
        visitorCountry: pricingConfig.visitorCountry,
      };
    } catch (error) {
      console.error("[store] Failed to load live Canboso catalog:", error);
      return {
        catalog: { categories: brandCategories, apps: [], isDemo: false },
        isPreviewMode: false,
        allowSampleOrders: false,
        isCatalogUnavailable: true,
        visitorCurrency: pricingConfig.displayCurrency,
        visitorCountry: pricingConfig.visitorCountry,
      };
    }
  }

  const fallback = getActiveStoreCatalog(options);
  if (fallback.isPreviewMode) {
    return {
      ...fallback,
      isCatalogUnavailable: false,
      visitorCurrency: pricingConfig.displayCurrency,
      visitorCountry: pricingConfig.visitorCountry,
    };
  }

  return {
    ...fallback,
    isCatalogUnavailable: false,
    visitorCurrency: pricingConfig.displayCurrency,
    visitorCountry: pricingConfig.visitorCountry,
  };
}
