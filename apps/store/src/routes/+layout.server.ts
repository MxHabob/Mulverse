import { getTopPopularAppSlugs } from "#lib/server/redis.js";
import {
  getStoreSiteOrigin,
  resolveActiveStoreCatalog,
} from "#lib/server/store-mode.js";
import { resolveLivePricingConfig } from "#lib/server/suppliers/pricing.js";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({
  url,
  request,
  cookies,
  locals,
}) => {
  const {
    catalog,
    isPreviewMode,
    allowSampleOrders,
    isCatalogUnavailable,
    isCompleteSync,
    visitorCurrency,
    visitorCountry,
    fxRates,
    currencyMatrix,
  } = await resolveActiveStoreCatalog({
    hostname: url.hostname,
    headers: request.headers,
    preferredCurrency: cookies.get("mulverse_currency"),
  });

  // Never let browsers hold a degraded partial-sync page in cache.
  (locals as { cacheControl?: string }).cacheControl =
    isCatalogUnavailable || isCompleteSync === false
      ? "private, no-cache"
      : "private, max-age=30, stale-while-revalidate=60";

  const siteOrigin = getStoreSiteOrigin(url.origin);
  const { launchDiscountPercent } = resolveLivePricingConfig();
  const popularAppSlugs = await getTopPopularAppSlugs(11).catch(() => []);

  return {
    apps: catalog.apps.filter((app) => app.status !== "draft"),
    categories: catalog.categories,
    isPreviewMode,
    allowSampleOrders,
    isCatalogUnavailable,
    visitorCurrency,
    visitorCountry,
    fxRates,
    currencyMatrix,
    siteOrigin,
    launchDiscountPercent,
    popularAppSlugs,
  };
};
