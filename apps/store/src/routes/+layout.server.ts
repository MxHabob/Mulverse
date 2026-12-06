import {
  getStoreSiteOrigin,
  resolveActiveStoreCatalog,
} from "#lib/server/store-mode.js";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({
  url,
  request,
  cookies,
  setHeaders,
}) => {
  setHeaders({
    "cache-control": "private, max-age=30, stale-while-revalidate=60",
  });
  const {
    catalog,
    isPreviewMode,
    allowSampleOrders,
    isCatalogUnavailable,
    visitorCurrency,
    visitorCountry,
    fxRates,
    currencyMatrix,
  } = await resolveActiveStoreCatalog({
    hostname: url.hostname,
    headers: request.headers,
    preferredCurrency: cookies.get("mulverse_currency"),
  });
  const siteOrigin = getStoreSiteOrigin(url.origin);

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
  };
};
