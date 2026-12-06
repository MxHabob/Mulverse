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
};

function getOrderSigningSecret(env: Record<string, string | undefined> = process.env): string {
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
  return [
    params.appSlug.trim().toLowerCase(),
    params.offerId.trim(),
    String(Math.max(1, Math.floor(params.quantity))),
    params.currency,
    normalizeMoneyKey(params.unitAmount),
    normalizeMoneyKey(params.totalAmount),
    String(params.issuedAt),
  ].join("|");
}

export function signOrderParams(
  params: SignedOrderParams,
  env: Record<string, string | undefined> = process.env,
): string {
  const hmac = createHmac("sha256", getOrderSigningSecret(env));
  hmac.update(buildCanonicalPayload(params));
  return hmac.digest("base64url").slice(0, 22);
}

export function buildSignedOrderPath(params: SignedOrderParams): string {
  const sig = signOrderParams(params);
  const query = new URLSearchParams();
  query.set("a", params.appSlug);
  query.set("o", params.offerId);
  query.set("q", String(Math.max(1, Math.floor(params.quantity))));
  query.set("c", params.currency);
  query.set("t", String(params.issuedAt));
  query.set("s", sig);
  return `/order?${query.toString()}`;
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
  const appSlug = url.searchParams.get("a")?.trim() ?? "";
  const offerId = url.searchParams.get("o")?.trim() ?? "";
  const rawQty = Number.parseInt(url.searchParams.get("q") ?? "1", 10);
  const rawCur = url.searchParams.get("c")?.trim() ?? "YER";
  const rawTs = Number.parseInt(url.searchParams.get("t") ?? "", 10);
  const sig = url.searchParams.get("s")?.trim() ?? "";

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

  const expectedSig = signOrderParams(
    {
      appSlug: app.slug,
      offerId: offer.id,
      quantity,
      currency,
      unitAmount,
      totalAmount,
      issuedAt: rawTs,
    },
    env,
  );

  const validSignature = constantTimeMatch(sig, expectedSig);
  return {
    validSignature,
    reason: validSignature ? undefined : "invalid-signature",
    app,
    offer,
    quantity,
    currency,
    calculation,
    issuedAt: rawTs,
  };
}
