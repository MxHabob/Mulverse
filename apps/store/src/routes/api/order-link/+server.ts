import { getServerEnv } from "#lib/server/server-env.js";
import { json, type RequestHandler } from "@sveltejs/kit";
import {
  calculateOfferTotal,
  clampOrderQuantity,
  getApp,
  getSubscription,
} from "@mulverse/catalog";
import {
  normalizeStoreDisplayCurrency,
  withOfferDisplayCurrency,
} from "#lib/currency-helpers.js";
import { buildSignedOrderPath } from "#lib/server/order-signing.js";
import {
  getStoreSiteOrigin,
  resolveActiveStoreCatalog,
} from "#lib/server/store-mode.js";

export const POST: RequestHandler = async ({ request, url }) => {
  let body: {
    app?: string;
    offer?: string;
    qty?: number;
    currency?: string;
  } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return json({ error: "Invalid request payload" }, { status: 400 });
  }

  const appSlug = typeof body.app === "string" ? body.app.trim() : "";
  const offerId = typeof body.offer === "string" ? body.offer.trim() : "";
  if (!appSlug || !offerId) {
    return json({ error: "Missing app or offer identifier" }, { status: 400 });
  }

  const currency = normalizeStoreDisplayCurrency(body.currency);
  const { catalog, currencyMatrix, fxRates } = await resolveActiveStoreCatalog({
    hostname: url.hostname,
    isDev: Boolean(import.meta.env?.DEV),
    headers: request.headers,
    preferredCurrency: currency,
  });

  const app = getApp(appSlug, catalog);
  const baseOffer = app
    ? getSubscription(app.slug, offerId, catalog)
    : undefined;
  if (!app || !baseOffer) {
    return json({ error: "Product or package not found" }, { status: 404 });
  }

  const offer = withOfferDisplayCurrency({
    appId: app.id,
    offer: baseOffer,
    targetCurrency: currency,
    matrix: currencyMatrix,
    fxRates,
  });

  const rawQty =
    typeof body.qty === "number" && Number.isFinite(body.qty) && body.qty > 0
      ? Math.floor(body.qty)
      : 1;
  const quantity = clampOrderQuantity(offer, rawQty);
  const calculation = calculateOfferTotal(offer, quantity);
  const unitAmount = calculation?.unitPrice ?? offer.price?.amount ?? 0;
  const totalAmount = calculation?.total ?? unitAmount * quantity;
  const issuedAt = Math.floor(Date.now() / 1000);

  const mergedEnv = getServerEnv();
  const signedPath = buildSignedOrderPath(
    {
      appSlug: app.slug,
      offerId: offer.id,
      quantity,
      currency,
      unitAmount,
      totalAmount,
      issuedAt,
    },
    mergedEnv,
  );

  const siteOrigin = getStoreSiteOrigin(url.origin);
  return json({
    signedPath,
    url: `${siteOrigin}${signedPath}`,
  });
};
