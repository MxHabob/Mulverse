import type { Catalog } from "@mulverse/catalog";
import { starterCatalog } from "@mulverse/catalog";
import { createLocalPreviewCatalog } from "@mulverse/catalog/preview";
import { STORE_CANONICAL_ORIGIN } from "#lib/config/site-config.js";

export type StoreRuntimeEnv = Record<string, string | undefined>;

export type StoreModeOptions = {
  hostname?: string;
  env?: StoreRuntimeEnv;
  isDev?: boolean;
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
      catalog: starterCatalog,
      isPreviewMode: false,
      allowSampleOrders: false,
    };
  }

  const publicEnv = isPublicEnvironment(options);
  if (!publicEnv && env.MULVERSE_STORE_MODE !== "commercial") {
    return {
      catalog: createLocalPreviewCatalog(starterCatalog),
      isPreviewMode: true,
      allowSampleOrders: env.MULVERSE_ALLOW_SAMPLE_ORDERS !== "false",
    };
  }

  // Optional non-production visual preview (e.g. staging) NEVER enables sample order sales by default.
  if (env.MULVERSE_STORE_MODE === "preview") {
    return {
      catalog: createLocalPreviewCatalog(starterCatalog),
      isPreviewMode: true,
      allowSampleOrders: false,
    };
  }

  return {
    catalog: starterCatalog,
    isPreviewMode: false,
    allowSampleOrders: false,
  };
}
