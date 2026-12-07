import { json } from "@sveltejs/kit";
import { normalizeStoreDisplayCurrency } from "#lib/currency-helpers.js";
import { resolveActiveStoreCatalog } from "#lib/server/store-mode.js";
import type { RequestHandler } from "./$types";

/**
 * Edge-cacheable read-only catalog endpoint for high-concurrency traffic.
 * Complete syncs are cached publicly at Vercel Edge / Cloudflare CDN for 5 minutes
 * with 1-hour stale-while-revalidate so hundreds of concurrent visitors share one edge copy.
 * Degraded/partial syncs use a short 15-second edge TTL so recovery propagates immediately.
 */
export const GET: RequestHandler = async ({ url, request, setHeaders }) => {
  const requestedCurrency = url.searchParams.get("currency");
  const normalizedCurrency = requestedCurrency
    ? normalizeStoreDisplayCurrency(requestedCurrency)
    : undefined;

  const resolved = await resolveActiveStoreCatalog({
    hostname: url.hostname,
    headers: request.headers,
    preferredCurrency: normalizedCurrency,
  });

  if (resolved.isCatalogUnavailable) {
    setHeaders({ "cache-control": "no-store" });
  } else if (resolved.isCompleteSync === false) {
    setHeaders({
      "cache-control":
        "public, max-age=10, s-maxage=15, stale-while-revalidate=30",
    });
  } else {
    setHeaders({
      "cache-control":
        "public, max-age=60, s-maxage=300, stale-while-revalidate=3600",
    });
  }

  return json({
    apps: resolved.catalog.apps.filter((app) => app.status !== "draft"),
    categories: resolved.catalog.categories,
    currency: resolved.visitorCurrency,
    fxRates: resolved.fxRates,
    currencyMatrix: resolved.currencyMatrix,
    isCatalogUnavailable: resolved.isCatalogUnavailable,
    syncedAt: resolved.syncedAt ?? null,
    suppliersSynced: resolved.suppliersSynced ?? 0,
    suppliersConfigured: resolved.suppliersConfigured ?? 0,
    isCompleteSync: resolved.isCompleteSync ?? true,
  });
};
