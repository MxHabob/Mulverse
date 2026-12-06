import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import {
  calculateOfferTotal,
  clampOrderQuantity,
  getApp,
  getSubscription,
  type App,
  type Catalog,
  type OfferCalculation,
  type Subscription,
} from "@mulverse/catalog";
import {
  normalizeStoreDisplayCurrency,
  type CurrencyPriceMatrix,
  type StoreDisplayCurrency,
  type StoreDisplayFxRates,
  withOfferDisplayCurrency,
} from "#lib/currency-helpers.js";
import bundledApprovedSnapshot from "#lib/server/data/approved-catalog.json" with { type: "json" };

export type SignedOrderParams = {
  appSlug: string;
  offerId: string;
  quantity: number;
  currency: StoreDisplayCurrency;
  unitAmount: number;
  totalAmount: number;
  issuedAt: number;
  receiptRef?: string;
};

export type VerifiedOrderResult = {
  validSignature: boolean;
  reason?:
    | "missing-params"
    | "invalid-signature"
    | "unknown-app"
    | "unknown-offer";
  app?: App;
  offer?: Subscription;
  quantity: number;
  currency: StoreDisplayCurrency;
  calculation?: OfferCalculation;
  issuedAt?: number;
  receiptRef?: string;
};

export function getOrderSigningSecret(env: Record<string, string | undefined> = process.env): string {
  const configured = env.MULVERSE_ORDER_SIGNING_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;

  const snapMeta = bundledApprovedSnapshot as { version?: number; published_at?: string };
  const seed = [
    "mulverse-signed-order-v1",
    String(snapMeta?.version ?? 0),
    String(snapMeta?.published_at ?? ""),
    env.MULVERSE_PLATFORM_API_URL?.trim() ?? "",
  ].join("|");
  return createHash("sha256").update(seed).digest("hex");
}

function normalizeMoneyKey(amount: number): string {
  if (!Number.isFinite(amount)) return "0";
  return Number(amount.toFixed(2)).toString();
}

function buildCanonicalPayload(params: SignedOrderParams): string {
  const baseParts = [
    params.appSlug.trim().toLowerCase(),
    params.offerId.trim(),
    String(Math.max(1, Math.floor(params.quantity))),
    params.currency,
    normalizeMoneyKey(params.unitAmount),
    normalizeMoneyKey(params.totalAmount),
    String(params.issuedAt),
  ];
  const cleanReceipt = params.receiptRef?.trim();
  if (cleanReceipt) {
    baseParts.push(cleanReceipt);
  }
  return baseParts.join("|");
}

export function signOrderParams(
  params: SignedOrderParams,
  env: Record<string, string | undefined> = process.env,
): string {
  const hmac = createHmac("sha256", getOrderSigningSecret(env));
  hmac.update(buildCanonicalPayload(params));
  return hmac.digest("base64url").slice(0, 22);
}

export function buildSignedOrderPath(
  params: SignedOrderParams,
  env: Record<string, string | undefined> = process.env,
): string {
  const sig = signOrderParams(params, env).slice(0, 16);
  const qty = Math.max(1, Math.floor(params.quantity));
  const payloadParts = [
    params.appSlug.trim().toLowerCase(),
    params.offerId.trim(),
    String(qty),
    params.currency,
    Math.max(0, Math.floor(params.issuedAt)).toString(36),
  ];
  const cleanReceipt = params.receiptRef?.trim();
  if (cleanReceipt) {
    payloadParts.push(cleanReceipt);
  }
  const encoded = Buffer.from(payloadParts.join("|"), "utf8").toString(
    "base64url",
  );
  return `/order?k=${encoded}.${sig}`;
}

export function extractOrderCurrencyFromUrl(url: URL): string | null {
  const direct = url.searchParams.get("c")?.replace(/\s+/g, "");
  if (direct) return direct;
  const rawToken = url.searchParams.get("k")?.replace(/\s+/g, "");
  if (!rawToken) return null;
  const dotIdx = rawToken.indexOf(".");
  if (dotIdx <= 0) return null;
  try {
    const decoded = Buffer.from(rawToken.slice(0, dotIdx), "base64url").toString(
      "utf8",
    );
    const parts = decoded.split("|");
    return parts[3] || null;
  } catch {
    return null;
  }
}

function constantTimeMatch(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, "utf8");
  const bBuf = Buffer.from(b, "utf8");
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

export function verifySignedOrderQuery(params: {
  url: URL;
  catalog: Catalog;
  currencyMatrix?: CurrencyPriceMatrix | null;
  fxRates?: StoreDisplayFxRates | null;
  env?: Record<string, string | undefined>;
}): VerifiedOrderResult {
  const { url, catalog, currencyMatrix, fxRates, env } = params;
  const cleanParam = (key: string) =>
    url.searchParams.get(key)?.replace(/\s+/g, "") ?? "";

  let appSlug = "";
  let offerId = "";
  let rawQty = 1;
  let rawCur = "YER";
  let rawTs = Number.NaN;
  let sig = "";
  let receiptRef: string | undefined;
  let isCompactToken = false;
  let forcedTamper = false;

  const rawToken = cleanParam("k");
  if (rawToken) {
    isCompactToken = true;
    const dotIdx = rawToken.lastIndexOf(".");
    if (dotIdx > 0) {
      try {
        const decoded = Buffer.from(
          rawToken.slice(0, dotIdx),
          "base64url",
        ).toString("utf8");
        const parts = decoded.split("|");
        if (parts.length === 5 || parts.length === 6) {
          appSlug = parts[0] ?? "";
          offerId = parts[1] ?? "";
          rawQty = Number.parseInt(parts[2] ?? "1", 10);
          rawCur = parts[3] ?? "YER";
          rawTs = Number.parseInt(parts[4] ?? "", 36);
          receiptRef = parts[5]?.trim() || undefined;
          sig = rawToken.slice(dotIdx + 1);
        }
      } catch {
        // invalid token falls through to missing-params
      }
    }
    // Reject attempts to append spoofing query parameters alongside a signed compact token
    const overrideQty = cleanParam("q");
    if (overrideQty) {
      const parsedOverride = Number.parseInt(overrideQty, 10);
      if (Number.isFinite(parsedOverride) && parsedOverride > 0 && parsedOverride !== rawQty) {
        rawQty = parsedOverride;
        forcedTamper = true;
      }
    }
    if (cleanParam("a") || cleanParam("o") || cleanParam("c") || cleanParam("p")) {
      forcedTamper = true;
    }
  } else {
    appSlug = cleanParam("a");
    offerId = cleanParam("o");
    rawQty = Number.parseInt(cleanParam("q") || "1", 10);
    rawCur = cleanParam("c") || "YER";
    rawTs = Number.parseInt(cleanParam("t"), 10);
    sig = cleanParam("s");
  }

  const currency = normalizeStoreDisplayCurrency(rawCur);
  const parsedQty = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1;

  if (!appSlug || !offerId || !sig || !Number.isFinite(rawTs)) {
    return {
      validSignature: false,
      reason: "missing-params",
      quantity: parsedQty,
      currency,
    };
  }

  const app = getApp(appSlug, catalog);
  if (!app) {
    return {
      validSignature: false,
      reason: "unknown-app",
      quantity: parsedQty,
      currency,
    };
  }

  const baseOffer = getSubscription(app.slug, offerId, catalog);
  if (!baseOffer) {
    return {
      validSignature: false,
      reason: "unknown-offer",
      app,
      quantity: parsedQty,
      currency,
    };
  }

  const offer = withOfferDisplayCurrency({
    appId: app.id,
    offer: baseOffer,
    targetCurrency: currency,
    matrix: currencyMatrix,
    fxRates,
  });
  const quantity = clampOrderQuantity(offer, parsedQty);
  const calculation = calculateOfferTotal(offer, quantity);
  const unitAmount = calculation?.unitPrice ?? offer.price?.amount ?? 0;
  const totalAmount = calculation?.total ?? unitAmount * quantity;

  const fullExpectedSig = signOrderParams(
    {
      appSlug: app.slug,
      offerId: offer.id,
      quantity,
      currency,
      unitAmount,
      totalAmount,
      issuedAt: rawTs,
      receiptRef,
    },
    env,
  );
  const expectedSig = isCompactToken
    ? fullExpectedSig.slice(0, 16)
    : fullExpectedSig;

  const validSignature = !forcedTamper && constantTimeMatch(sig, expectedSig);
  return {
    validSignature,
    reason: validSignature ? undefined : "invalid-signature",
    app,
    offer,
    quantity,
    currency,
    calculation,
    issuedAt: rawTs,
    receiptRef: validSignature ? receiptRef : undefined,
  };
}
