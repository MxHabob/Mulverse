import {
  calculateOfferTotal,
  clampOrderQuantity,
  getApp,
  getSubscription,
  getText,
  isOfferOrderable,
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
  resolveActiveStoreCatalog,
  getStoreSiteOrigin,
} from "#lib/server/store-mode.js";
import { getLiveOfferEconomics } from "#lib/server/suppliers/live-sync.js";
import { sendOrderToTelegramAdmin } from "#lib/server/telegram-orders.js";

const DISPATCH_WINDOW_MS = 60_000;
const DISPATCH_MAX_PER_WINDOW = 12;
const dispatchRateMap = new Map<string, number[]>();

function isDispatchRateLimited(ipKey: string, nowMs = Date.now()): boolean {
  const cutoff = nowMs - DISPATCH_WINDOW_MS;
  const timestamps = (dispatchRateMap.get(ipKey) ?? []).filter(
    (ts) => ts > cutoff,
  );
  if (timestamps.length >= DISPATCH_MAX_PER_WINDOW) {
    dispatchRateMap.set(ipKey, timestamps);
    return true;
  }
  timestamps.push(nowMs);
  dispatchRateMap.set(ipKey, timestamps);
  if (dispatchRateMap.size > 5_000) {
    for (const [key, list] of dispatchRateMap) {
      if (list.every((ts) => ts <= cutoff)) dispatchRateMap.delete(key);
    }
  }
  return false;
}

function resolveWarrantyDays(offer: Subscription | undefined): number {
  const duration = offer?.warranty?.duration;
  if (!duration || !Number.isFinite(duration.value) || duration.value <= 0) {
    return 0;
  }
  if (duration.unit === "day") return Math.round(duration.value);
  if (duration.unit === "hour")
    return Math.max(1, Math.round(duration.value / 24));
  if (duration.unit === "month") return Math.round(duration.value * 30);
  if (duration.unit === "year") return Math.round(duration.value * 365);
  return 0;
}

export const POST: RequestHandler = async ({
  request,
  url,
  getClientAddress,
}) => {
  let body: {
    app?: string;
    offer?: string;
    qty?: number;
    currency?: string;
    dispatch?: boolean;
    walletLabel?: string;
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

  if (body.dispatch === true) {
    let clientIp = "unknown";
    try {
      clientIp = getClientAddress();
    } catch {
      clientIp =
        request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        "unknown";
    }
    if (isDispatchRateLimited(clientIp)) {
      return json(
        { error: "Too many order requests, please wait a moment." },
        { status: 429 },
      );
    }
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

  if (
    !isOfferOrderable(app, baseOffer) ||
    !baseOffer.price ||
    baseOffer.price.amount <= 0
  ) {
    return json(
      { error: "This package is currently unavailable for ordering." },
      { status: 409 },
    );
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
  if (totalAmount <= 0) {
    return json({ error: "Invalid calculated order total" }, { status: 409 });
  }

  const issuedAt = Math.floor(Date.now() / 1000);
  const supplierAttr = offer.attributes?.find((a) => a.id === "supplier-code");
  const supplierCode = supplierAttr
    ? getText(supplierAttr.value, "en").trim()
    : undefined;
  const warrantyDays = resolveWarrantyDays(offer);
  // Always generate a fresh server-controlled order ID so callers cannot bind an existing cert to a new product.
  const orderId = generateOrderId(issuedAt);

  const mergedEnv = getServerEnv();
  const signedPath = buildSignedOrderPath(
    {
      orderId,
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

  let telegramDispatched = false;
  if (body.dispatch === true) {
    const totalFormatted =
      formatStorePrice({ amount: totalAmount, currency }, "ar") ??
      `${totalAmount} ${currency}`;
    const unitEconomics = getLiveOfferEconomics(app.slug, offer.id);
    const landedCostYer = unitEconomics
      ? unitEconomics.landedCostYer * quantity
      : undefined;
    const netProfitYer =
      unitEconomics && currency === "YER"
        ? Math.round(totalAmount - unitEconomics.landedCostYer * quantity)
        : unitEconomics
          ? unitEconomics.netProfitYer * quantity
          : undefined;

    const tgResult = await sendOrderToTelegramAdmin(
      {
        orderId,
        appName: getText(app.name, "ar"),
        offerName: getText(offer.name, "ar"),
        supplierCode,
        quantity,
        totalFormatted,
        currency,
        landedCostYer,
        netProfitYer,
        warrantyDays,
        walletLabel:
          typeof body.walletLabel === "string"
            ? body.walletLabel.trim()
            : undefined,
        orderUrl: fullUrl,
        issuedAt,
      },
      mergedEnv,
    ).catch(() => ({ ok: false as const }));
    telegramDispatched = tgResult.ok;
  }

  return json({
    orderId,
    signedPath,
    url: fullUrl,
    telegramDispatched,
  });
};
