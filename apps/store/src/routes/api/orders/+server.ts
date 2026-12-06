import { getServerEnv } from "#lib/server/server-env.js";
import { json, type RequestHandler } from "@sveltejs/kit";
import {
  calculateOfferTotal,
  clampOrderQuantity,
  getApp,
  getSubscription,
  getText,
} from "@mulverse/catalog";
import {
  formatStoreDuration,
  formatStorePrice,
  formatStoreWarranty,
} from "#lib/catalog-format.js";
import {
  defaultStoreOrderConfig,
  getWalletNumber,
} from "#lib/config/order-config.js";
import {
  normalizeStoreDisplayCurrency,
  withOfferDisplayCurrency,
} from "#lib/currency-helpers.js";
import { buildSignedOrderPath } from "#lib/server/order-signing.js";
import {
  detectReceiptImageFormat,
  storeReceiptImage,
} from "#lib/server/receipt-storage.js";
import {
  getStoreSiteOrigin,
  resolveActiveStoreCatalog,
} from "#lib/server/store-mode.js";
import { sendOrderToTelegram } from "#lib/server/telegram-orders.js";

export const POST: RequestHandler = async ({ request, url }) => {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return json({ error: "Invalid multipart form data" }, { status: 400 });
  }

  const appSlug = String(formData.get("app") ?? "").trim();
  const offerId = String(formData.get("offer") ?? "").trim();
  if (!appSlug || !offerId) {
    return json({ error: "Missing app or offer identifier" }, { status: 400 });
  }

  const receiptEntry = formData.get("receipt");
  if (!(receiptEntry instanceof File) || receiptEntry.size <= 0) {
    return json({ error: "Receipt image is required" }, { status: 400 });
  }
  if (receiptEntry.size > 10 * 1024 * 1024) {
    return json({ error: "Receipt image exceeds 10MB limit" }, { status: 413 });
  }

  const receiptBytes = new Uint8Array(await receiptEntry.arrayBuffer());
  const detectedFormat = detectReceiptImageFormat(receiptBytes);
  if (!detectedFormat) {
    return json(
      { error: "Unsupported receipt image format (PNG, JPG, WEBP, AVIF only)" },
      { status: 400 },
    );
  }

  const mergedEnv = getServerEnv();
  const currency = normalizeStoreDisplayCurrency(
    String(formData.get("currency") ?? "YER"),
  );
  const { catalog, currencyMatrix, fxRates } = await resolveActiveStoreCatalog({
    hostname: url.hostname,
    isDev: Boolean(import.meta.env?.DEV),
    headers: request.headers,
    preferredCurrency: currency,
  });

  const app = getApp(appSlug, catalog);
  const baseOffer = app ? getSubscription(app.slug, offerId, catalog) : undefined;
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

  const rawQty = Number.parseInt(String(formData.get("qty") ?? "1"), 10);
  const quantity = clampOrderQuantity(
    offer,
    Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1,
  );
  const calculation = calculateOfferTotal(offer, quantity);
  const unitAmount = calculation?.unitPrice ?? offer.price?.amount ?? 0;
  const totalAmount = calculation?.total ?? unitAmount * quantity;
  const issuedAt = Math.floor(Date.now() / 1000);

  // 1. Persist receipt image (Vercel Blob in production, signed .local-receipts locally)
  const stored = await storeReceiptImage({
    bytes: receiptBytes,
    format: detectedFormat,
    appSlug: app.slug,
    env: mergedEnv,
  });

  // 2. Cryptographically sign the order + receipt reference
  const signedPath = buildSignedOrderPath(
    {
      appSlug: app.slug,
      offerId: offer.id,
      quantity,
      currency,
      unitAmount,
      totalAmount,
      issuedAt,
      receiptRef: stored.receiptRef,
    },
    mergedEnv,
  );
  const siteOrigin = getStoreSiteOrigin(url.origin);
  const orderUrl = `${siteOrigin}${signedPath}`;

  // 3. Dispatch instant photo + verified order notification to Telegram bot (server-only)
  const methodId = String(formData.get("method") ?? "").trim();
  const method = defaultStoreOrderConfig.paymentMethods.find(
    (entry) => entry.id === methodId,
  );
  const walletNum = getWalletNumber(method);
  const walletLabel = method
    ? walletNum
      ? `${getText(method.name, "ar")} (${walletNum})`
      : getText(method.name, "ar")
    : undefined;

  const accountAttr = offer.attributes?.find((a) => a.id === "account-type");
  const accountTypeText = accountAttr
    ? getText(accountAttr.value, "ar").trim()
    : undefined;
  const durationText = formatStoreDuration(offer.duration, "ar");
  const warrantyText = formatStoreWarranty(offer.warranty, "ar");
  const totalFormatted =
    formatStorePrice({ amount: totalAmount, currency }, "ar") ??
    `${totalAmount} ${currency}`;

  const accountHandle = String(formData.get("accountHandle") ?? "")
    .trim()
    .slice(0, 160);
  const note = String(formData.get("note") ?? "")
    .trim()
    .slice(0, 400);

  const telegramResult = await sendOrderToTelegram({
    appName: getText(app.name, "ar"),
    offerName: getText(offer.name, "ar"),
    offerId: offer.id,
    accountType: accountTypeText,
    duration: durationText,
    warranty: warrantyText,
    quantity,
    totalFormatted,
    currency,
    walletLabel,
    accountHandle,
    note,
    orderUrl,
    receiptBytes,
    receiptFormat: detectedFormat,
    env: mergedEnv,
  });

  return json({
    ok: true,
    orderUrl,
    signedPath,
    receiptStored: stored.storage !== "none",
    receiptStorage: stored.storage,
    telegramSent: telegramResult.sent,
  });
};
