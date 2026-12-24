import {
  calculateOfferTotal,
  clampOrderQuantity,
  getApp,
  getSubscription,
  getText,
  type App,
  type Subscription,
} from "@mulverse/catalog";
import { json, type RequestHandler } from "@sveltejs/kit";
import { formatStorePrice } from "#lib/catalog-format.js";
import {
  normalizeStoreDisplayCurrency,
  withOfferDisplayCurrency,
} from "#lib/currency-helpers.js";
import {
  buildSignedOrderPath,
  generateOrderId,
} from "#lib/server/order-signing.js";
import { getServerEnv } from "#lib/server/server-env.js";
import {
  getStoreSiteOrigin,
  resolveActiveStoreCatalog,
} from "#lib/server/store-mode.js";
import { sendOrderToTelegramAdmin } from "#lib/server/telegram-orders.js";

function resolveWarrantyDays(offer: Subscription | undefined): number {
  const duration = offer?.warranty?.duration;
  if (!duration || !Number.isFinite(duration.value) || duration.value <= 0) {
    return 0;
  }
  if (duration.unit === "day") return Math.round(duration.value);
  if (duration.unit === "hour") return Math.max(1, Math.round(duration.value / 24));
  if (duration.unit === "month") return Math.round(duration.value * 30);
  if (duration.unit === "year") return Math.round(duration.value * 365);
  return 0;
}

export const POST: RequestHandler = async ({ request, url }) => {
  let body: {
    app?: string;
    offer?: string;
    qty?: number;
    currency?: string;
    dispatch?: boolean;
    walletLabel?: string;
    orderId?: string;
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
  const supplierAttr = offer.attributes?.find((a) => a.id === "supplier-code");
  const supplierCode = supplierAttr
    ? getText(supplierAttr.value, "en").trim()
    : undefined;
  const warrantyDays = resolveWarrantyDays(offer);
  const requestedOrderId =
    typeof body.orderId === "string" && /^MV-\d{6}-[A-Z0-9]{4}$/.test(body.orderId.trim())
      ? body.orderId.trim()
      : generateOrderId(issuedAt);

  const mergedEnv = getServerEnv();
  const signedPath = buildSignedOrderPath(
    {
      orderId: requestedOrderId,
      appSlug: app.slug,
      offerId: offer.id,
      quantity,
      currency,
      unitAmount,
      totalAmount,
      warrantyDays,
      supplierCode,
      issuedAt,
    },
    mergedEnv,
  );

  const siteOrigin = getStoreSiteOrigin(url.origin);
  const fullUrl = `${siteOrigin}${signedPath}`;

  if (body.dispatch === true) {
    const totalFormatted =
      formatStorePrice({ amount: totalAmount, currency }, "ar") ??
      `${totalAmount} ${currency}`;
    await sendOrderToTelegramAdmin(
      {
        orderId: requestedOrderId,
        appName: getText(app.name, "ar"),
        offerName: getText(offer.name, "ar"),
        supplierCode,
        quantity,
        totalFormatted,
        currency,
        warrantyDays,
        walletLabel:
          typeof body.walletLabel === "string" ? body.walletLabel.trim() : undefined,
        orderUrl: fullUrl,
        issuedAt,
      },
      mergedEnv,
    ).catch(() => null);
  }

  return json({
    orderId: requestedOrderId,
    signedPath,
    url: fullUrl,
  });
};
