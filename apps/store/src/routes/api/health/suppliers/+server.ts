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

  // Public diagnostics share the storefront sync and cannot force upstream requests.
  const resolved = await resolveActiveStoreCatalog({
    hostname: url.hostname,
    headers: request.headers,
  });

  const activeApps = resolved.catalog.apps.filter(
    (app) => app.status !== "draft",
  );
  const totalPackages = activeApps.reduce(
    (sum, app) => sum + app.subscriptions.length,
    0,
  );

  const complete =
    resolved.isCompleteSync ?? resolved.source === "platform-api";
  return json({
    status: resolved.isCatalogUnavailable
      ? "unavailable"
      : !complete
        ? "degraded"
        : "healthy",
    source: resolved.source,
    syncedAt: resolved.syncedAt ?? null,
    suppliersConfigured: resolved.suppliersConfigured ?? 0,
    suppliersSynced: resolved.suppliersSynced ?? 0,
    isCompleteSync: complete,
    appsCount: activeApps.length,
    packagesCount: totalPackages,
    suppliers: resolved.supplierHealth ?? [],
  });
};
