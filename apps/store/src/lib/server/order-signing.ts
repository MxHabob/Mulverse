import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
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

export type SignedOrderParams = {
  orderId?: string;
  appSlug: string;
  offerId: string;
  quantity: number;
  currency: StoreDisplayCurrency;
  unitAmount: number;
  totalAmount: number;
  warrantyDays?: number;
  supplierCode?: string;
  issuedAt: number;
};

export type OrderApprovalStatus =
  | "approved"
  | "replaced"
  | "refunded"
  | "rejected";

export type ApprovalCertificate = {
  valid: boolean;
  orderId: string;
  status: OrderApprovalStatus;
  approvedAt: number;
  warrantyEndsAt?: number;
  adminTag?: string;
};

export type VerifiedOrderResult = {
  validSignature: boolean;
  reason?:
    | "missing-params"
    | "invalid-signature"
    | "unknown-app"
    | "unknown-offer";
  orderId?: string;
  app?: App;
  offer?: Subscription;
  quantity: number;
  currency: StoreDisplayCurrency;
  calculation?: OfferCalculation;
  issuedAt?: number;
  warrantyDays?: number;
  supplierCode?: string;
};

const ORDER_ID_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/**
 * Generates a short, human-readable order reference (e.g. `MV-261224-7K9P`).
 */
export function generateOrderId(
  issuedAtSeconds = Math.floor(Date.now() / 1000),
): string {
  const date = new Date(Math.max(0, issuedAtSeconds) * 1000);
  const yy = String(date.getUTCFullYear()).slice(-2);
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const bytes = randomBytes(4);
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += ORDER_ID_ALPHABET[(bytes[i] ?? 0) % ORDER_ID_ALPHABET.length];
  }
  return `MV-${yy}${mm}${dd}-${suffix}`;
}

const EPHEMERAL_DEV_SECRET = randomBytes(32).toString("hex");

export function getOrderSigningSecret(
  env: Record<string, string | undefined> = process.env,
): string {
  const configured = env.MULVERSE_ORDER_SIGNING_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;

  const isProd = (env.NODE_ENV ?? process.env.NODE_ENV) === "production";
  if (isProd) {
    throw new Error(
      "MULVERSE_ORDER_SIGNING_SECRET (>= 16 chars) is required in production.",
    );
  }
  return EPHEMERAL_DEV_SECRET;
}

export function computeOrderSnapshotDigest(params: {
  orderId: string;
  appSlug: string;
  offerId: string;
  quantity: number;
  currency: string;
  totalAmount: number;
}): string {
  const canonical = [
    params.orderId.trim().toUpperCase(),
    params.appSlug.trim().toLowerCase(),
    params.offerId.trim(),
    String(Math.max(1, Math.floor(params.quantity))),
    normalizeStoreDisplayCurrency(params.currency),
    normalizeMoneyKey(params.totalAmount),
  ].join("|");
  return createHash("sha256")
    .update(canonical)
    .digest("base64url")
    .slice(0, 10);
}

export type VerifiedV3Token = {
  orderId: string;
  appSlug: string;
  offerId: string;
  quantity: number;
  currency: StoreDisplayCurrency;
  unitAmount: number;
  totalAmount: number;
  warrantyDays: number;
  supplierCode?: string;
  issuedAt: number;
  orderDigest: string;
};

/**
 * Verifies a `v3` compact order token (`k`) purely cryptographically without needing a catalog.
 */
export function verifyV3OrderToken(
  rawToken: string | null | undefined,
  env: Record<string, string | undefined> = process.env,
): VerifiedV3Token | null {
  const clean = rawToken?.replace(/\s+/g, "");
  if (!clean) return null;
  const dotIdx = clean.lastIndexOf(".");
  if (dotIdx <= 0) return null;
  try {
    const encoded = clean.slice(0, dotIdx);
    const sig = clean.slice(dotIdx + 1);
    const decoded = Buffer.from(encoded, "base64url").toString("utf8");
    const parts = decoded.split("|");
    if (parts.length !== 11 || parts[0] !== "v3") return null;

    const orderId = (parts[1] ?? "").trim().toUpperCase();
    const appSlug = (parts[2] ?? "").trim().toLowerCase();
    const offerId = (parts[3] ?? "").trim();
    const quantity = Number.parseInt(parts[4] ?? "1", 10);
    const currency = normalizeStoreDisplayCurrency(parts[5] ?? "YER");
    const unitAmount = Number(parts[6] ?? "0");
    const totalAmount = Number(parts[7] ?? "0");
    const warrantyDays = Math.max(0, Number.parseInt(parts[8] ?? "0", 10) || 0);
    const supplierCode = parts[9] || undefined;
    const issuedAt = Number.parseInt(parts[10] ?? "", 36);

    if (
      !orderId ||
      !appSlug ||
      !offerId ||
      !Number.isFinite(quantity) ||
      quantity < 1 ||
      !Number.isFinite(unitAmount) ||
      !Number.isFinite(totalAmount) ||
      !Number.isFinite(issuedAt) ||
      issuedAt <= 0
    ) {
      return null;
    }

    const expectedSig = signOrderParams(
      {
        orderId,
        appSlug,
        offerId,
        quantity,
        currency,
        unitAmount,
        totalAmount,
        warrantyDays,
        supplierCode: supplierCode ?? "",
        issuedAt,
      },
      env,
    ).slice(0, 16);

    if (!constantTimeMatch(sig, expectedSig)) return null;

    return {
      orderId,
      appSlug,
      offerId,
      quantity,
      currency,
      unitAmount,
      totalAmount,
      warrantyDays,
      supplierCode,
      issuedAt,
      orderDigest: computeOrderSnapshotDigest({
        orderId,
        appSlug,
        offerId,
        quantity,
        currency,
        totalAmount,
      }),
    };
  } catch {
    return null;
  }
}

function normalizeMoneyKey(amount: number): string {
  if (!Number.isFinite(amount)) return "0";
  return Number(amount.toFixed(2)).toString();
}

function buildCanonicalPayload(params: SignedOrderParams): string {
  if (params.orderId) {
    return [
      "v3",
      params.orderId.trim().toUpperCase(),
      params.appSlug.trim().toLowerCase(),
      params.offerId.trim(),
      String(Math.max(1, Math.floor(params.quantity))),
      params.currency,
      normalizeMoneyKey(params.unitAmount),
      normalizeMoneyKey(params.totalAmount),
      String(Math.max(0, Math.floor(params.warrantyDays ?? 0))),
      (params.supplierCode ?? "").trim(),
      String(params.issuedAt),
    ].join("|");
  }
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

export function buildSignedOrderPath(
  params: SignedOrderParams,
  env: Record<string, string | undefined> = process.env,
): string {
  const qty = Math.max(1, Math.floor(params.quantity));
  const issuedAt = Math.max(0, Math.floor(params.issuedAt));
  if (params.orderId) {
    const orderId = params.orderId.trim().toUpperCase();
    const warrantyDays = Math.max(0, Math.floor(params.warrantyDays ?? 0));
    const supplierCode = (params.supplierCode ?? "").trim();
    const normalized: SignedOrderParams = {
      ...params,
      orderId,
      quantity: qty,
      warrantyDays,
      supplierCode,
      issuedAt,
    };
    const sig = signOrderParams(normalized, env).slice(0, 16);
    const payload = [
      "v3",
      orderId,
      params.appSlug.trim().toLowerCase(),
      params.offerId.trim(),
      String(qty),
      params.currency,
      normalizeMoneyKey(params.unitAmount),
      normalizeMoneyKey(params.totalAmount),
      String(warrantyDays),
      supplierCode,
      issuedAt.toString(36),
    ].join("|");
    const encoded = Buffer.from(payload, "utf8").toString("base64url");
    return `/order?k=${encoded}.${sig}`;
  }

  const sig = signOrderParams(params, env).slice(0, 16);
  const payload = [
    params.appSlug.trim().toLowerCase(),
    params.offerId.trim(),
    String(qty),
    params.currency,
    issuedAt.toString(36),
  ].join("|");
  const encoded = Buffer.from(payload, "utf8").toString("base64url");
  return `/order?k=${encoded}.${sig}`;
}

export function signApprovalCertificate(
  params: {
    orderId: string;
    status: OrderApprovalStatus;
    approvedAt: number;
    warrantyEndsAt?: number;
    adminTag?: string;
    orderDigest?: string;
  },
  env: Record<string, string | undefined> = process.env,
): string {
  const orderId = params.orderId.trim().toUpperCase();
  const approvedAt = Math.max(0, Math.floor(params.approvedAt));
  const warrantyEndsAt = Math.max(0, Math.floor(params.warrantyEndsAt ?? 0));
  const adminTag = (params.adminTag ?? "")
    .replace(/\|/g, "")
    .trim()
    .slice(0, 32);
  const orderDigest = (params.orderDigest ?? "")
    .replace(/\|/g, "")
    .trim()
    .slice(0, 16);
  const parts = [
    "c1",
    orderId,
    params.status,
    approvedAt.toString(36),
    warrantyEndsAt > 0 ? warrantyEndsAt.toString(36) : "0",
    adminTag,
  ];
  if (orderDigest) {
    parts.push(orderDigest);
  }
  const payload = parts.join("|");
  const hmac = createHmac("sha256", getOrderSigningSecret(env));
  hmac.update(payload);
  const sig = hmac.digest("base64url").slice(0, 16);
  const encoded = Buffer.from(payload, "utf8").toString("base64url");
  return `${encoded}.${sig}`;
}

export function verifyApprovalCertificate(
  certToken: string | null | undefined,
  expectedOrderId?: string,
  env: Record<string, string | undefined> = process.env,
  expectedOrderDigest?: string,
): ApprovalCertificate | null {
  const clean = certToken?.replace(/\s+/g, "");
  if (!clean) return null;
  const dotIdx = clean.lastIndexOf(".");
  if (dotIdx <= 0) return null;
  try {
    const encoded = clean.slice(0, dotIdx);
    const sig = clean.slice(dotIdx + 1);
    const payload = Buffer.from(encoded, "base64url").toString("utf8");
    const parts = payload.split("|");
    if ((parts.length !== 6 && parts.length !== 7) || parts[0] !== "c1") {
      return null;
    }

    const orderId = parts[1] ?? "";
    const status = parts[2] as OrderApprovalStatus;
    if (
      !orderId ||
      !["approved", "replaced", "refunded", "rejected"].includes(status)
    ) {
      return null;
    }
    if (expectedOrderId && orderId !== expectedOrderId.trim().toUpperCase()) {
      return null;
    }
    const approvedAt = Number.parseInt(parts[3] ?? "", 36);
    const warrantyEndsAtRaw = Number.parseInt(parts[4] ?? "0", 36);
    const adminTag = parts[5] || undefined;
    const certDigest = parts[6] || undefined;
    if (!Number.isFinite(approvedAt) || approvedAt <= 0) return null;
    if (
      certDigest &&
      expectedOrderDigest &&
      certDigest !== expectedOrderDigest
    ) {
      return null;
    }

    const hmac = createHmac("sha256", getOrderSigningSecret(env));
    hmac.update(payload);
    const expectedSig = hmac.digest("base64url").slice(0, 16);
    if (!constantTimeMatch(sig, expectedSig)) return null;

    return {
      valid: true,
      orderId,
      status,
      approvedAt,
      warrantyEndsAt:
        Number.isFinite(warrantyEndsAtRaw) && warrantyEndsAtRaw > 0
          ? warrantyEndsAtRaw
          : undefined,
      adminTag,
    };
  } catch {
    return null;
  }
}

export function extractOrderCurrencyFromUrl(url: URL): string | null {
  const direct = url.searchParams.get("c")?.replace(/\s+/g, "");
  if (direct) return direct;
  const rawToken = url.searchParams.get("k")?.replace(/\s+/g, "");
  if (!rawToken) return null;
  const dotIdx = rawToken.lastIndexOf(".");
  if (dotIdx <= 0) return null;
  try {
    const decoded = Buffer.from(
      rawToken.slice(0, dotIdx),
      "base64url",
    ).toString("utf8");
    const parts = decoded.split("|");
    if (parts[0] === "v3") {
      return parts[5] || null;
    }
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

  let orderId: string | undefined;
  let appSlug = "";
  let offerId = "";
  let rawQty = 1;
  let rawCur = "YER";
  let snapshotUnitAmount: number | undefined;
  let snapshotTotalAmount: number | undefined;
  let snapshotWarrantyDays: number | undefined;
  let snapshotSupplierCode: string | undefined;
  let rawTs = Number.NaN;
  let sig = "";
  let isCompactToken = false;
  let isV3Token = false;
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
        if (parts.length === 11 && parts[0] === "v3") {
          isV3Token = true;
          orderId = parts[1] ?? "";
          appSlug = parts[2] ?? "";
          offerId = parts[3] ?? "";
          rawQty = Number.parseInt(parts[4] ?? "1", 10);
          rawCur = parts[5] ?? "YER";
          snapshotUnitAmount = Number(parts[6] ?? "0");
          snapshotTotalAmount = Number(parts[7] ?? "0");
          snapshotWarrantyDays = Number.parseInt(parts[8] ?? "0", 10);
          snapshotSupplierCode = parts[9] || undefined;
          rawTs = Number.parseInt(parts[10] ?? "", 36);
          sig = rawToken.slice(dotIdx + 1);
        } else if (parts.length === 5) {
          appSlug = parts[0] ?? "";
          offerId = parts[1] ?? "";
          rawQty = Number.parseInt(parts[2] ?? "1", 10);
          rawCur = parts[3] ?? "YER";
          rawTs = Number.parseInt(parts[4] ?? "", 36);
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
      if (
        Number.isFinite(parsedOverride) &&
        parsedOverride > 0 &&
        parsedOverride !== rawQty
      ) {
        rawQty = parsedOverride;
        forcedTamper = true;
      }
    }
    if (
      cleanParam("a") ||
      cleanParam("o") ||
      cleanParam("c") ||
      cleanParam("p")
    ) {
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

  if (
    isV3Token &&
    orderId &&
    Number.isFinite(snapshotUnitAmount) &&
    Number.isFinite(snapshotTotalAmount)
  ) {
    const expectedSig = signOrderParams(
      {
        orderId,
        appSlug,
        offerId,
        quantity: parsedQty,
        currency,
        unitAmount: snapshotUnitAmount ?? 0,
        totalAmount: snapshotTotalAmount ?? 0,
        warrantyDays: snapshotWarrantyDays ?? 0,
        supplierCode: snapshotSupplierCode ?? "",
        issuedAt: rawTs,
      },
      env,
    ).slice(0, 16);

    const validSignature = !forcedTamper && constantTimeMatch(sig, expectedSig);
    const app = getApp(appSlug, catalog);
    const baseOffer = app
      ? getSubscription(app.slug, offerId, catalog)
      : undefined;
    const offer =
      app && baseOffer
        ? withOfferDisplayCurrency({
            appId: app.id,
            offer: baseOffer,
            targetCurrency: currency,
            matrix: currencyMatrix,
            fxRates,
          })
        : undefined;

    const unitPrice = snapshotUnitAmount ?? 0;
    const total = snapshotTotalAmount ?? 0;
    const subtotal = Number((unitPrice * parsedQty).toFixed(2));
    const discountAmount = Math.max(0, Number((subtotal - total).toFixed(2)));

    return {
      validSignature,
      reason: validSignature ? undefined : "invalid-signature",
      orderId,
      app,
      offer,
      quantity: parsedQty,
      currency,
      calculation: {
        quantity: parsedQty,
        unitPrice,
        effectiveUnitPrice:
          parsedQty > 0 ? Number((total / parsedQty).toFixed(2)) : unitPrice,
        subtotal,
        discountAmount,
        bonusUnits: 0,
        total,
        currency,
        compareAtSavingsPercent: 0,
      },
      issuedAt: rawTs,
      warrantyDays:
        snapshotWarrantyDays && snapshotWarrantyDays > 0
          ? snapshotWarrantyDays
          : undefined,
      supplierCode: snapshotSupplierCode,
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
  };
}
