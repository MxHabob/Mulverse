import { json } from "@sveltejs/kit";
import { normalizeStoreDisplayCurrency } from "#lib/currency-helpers.js";
import { resolveActiveStoreCatalog } from "#lib/server/store-mode.js";
import type { RequestHandler } from "./$types";

/** Cache only explicit-currency responses shared by visitors. */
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

  if (
    resolved.isCatalogUnavailable ||
    !normalizedCurrency ||
    resolved.isCompleteSync === false
  ) {
    setHeaders({ "cache-control": "no-store" });
  } else {
    setHeaders({
      "cache-control":
        "public, max-age=30, s-maxage=120, stale-while-revalidate=300",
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
    isCompleteSync:
      resolved.isCompleteSync ?? resolved.source === "platform-api",
  });
};
