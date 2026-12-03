import { starterCatalog } from "@mulverse/catalog";
import { createLocalPreviewCatalog } from "@mulverse/catalog/preview";
import type { Catalog } from "@mulverse/catalog";
import { STORE_CANONICAL_ORIGIN } from "#lib/config/site-config.js";

/**
 * Returns true strictly in deployed public production environments.
 * Local dev, `vite preview`, and staging/preview deployments default to `false`
 * so default YER test plans remain isolated from live commercial production.
 */
export function isCommercialProductionEnvironment(): boolean {
  return (
    process.env.VERCEL_ENV === "production" ||
    process.env.MULVERSE_STORE_MODE === "production"
  );
}

export function getStoreSiteOrigin(requestOrigin?: string): string {
  const configured = process.env.PUBLIC_STORE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  if (isCommercialProductionEnvironment()) return STORE_CANONICAL_ORIGIN;
  return requestOrigin?.replace(/\/+$/, "") || STORE_CANONICAL_ORIGIN;
}

export function getActiveStoreCatalog(): {
  catalog: Catalog;
  isPreviewMode: boolean;
} {
  if (isCommercialProductionEnvironment()) {
    return {
      catalog: starterCatalog,
      isPreviewMode: false,
    };
  }
  return {
    catalog: createLocalPreviewCatalog(starterCatalog),
    isPreviewMode: true,
  };
}
