import { json } from "@sveltejs/kit";
import { resolveActiveStoreCatalog } from "#lib/server/store-mode.js";
import type { RequestHandler } from "./$types";

/**
 * Read-only operational diagnostics endpoint for verifying live supplier sync health
 * in production without exposing any API keys, URLs, or real supplier identities.
 */
export const GET: RequestHandler = async ({ url, request, setHeaders }) => {
  setHeaders({
    "cache-control": "no-store",
    "x-robots-tag": "noindex, nofollow, noarchive",
  });

  const refresh = url.searchParams.get("refresh") === "1";
  const resolved = await resolveActiveStoreCatalog({
    hostname: url.hostname,
    headers: request.headers,
    bypassCatalogCache: refresh,
  });

  const activeApps = resolved.catalog.apps.filter(
    (app) => app.status !== "draft",
  );
  const totalPackages = activeApps.reduce(
    (sum, app) => sum + app.subscriptions.length,
    0,
  );

  return json({
    status: resolved.isCatalogUnavailable
      ? "unavailable"
      : resolved.isCompleteSync === false
        ? "degraded"
        : "healthy",
    source: resolved.source,
    syncedAt: resolved.syncedAt ?? null,
    suppliersConfigured: resolved.suppliersConfigured ?? 0,
    suppliersSynced: resolved.suppliersSynced ?? 0,
    isCompleteSync: resolved.isCompleteSync ?? false,
    appsCount: activeApps.length,
    packagesCount: totalPackages,
    suppliers: resolved.supplierHealth ?? [],
  });
};
