import type {
  ActivationMode,
  SupplierAuthMode,
  SupplierKind,
} from "#lib/commerce-sdk/index.js";
import type {
  LocalSupplierConfig,
  RawFetchedSupplierOffer,
  SupplierFetchResult,
} from "./types.js";

const ALLOWED_READ_ONLY_PATHS: Record<string, readonly string[]> = {
  canboso: [
    "/api/v2/telegram-buyer/balance",
    "/api/v2/telegram-buyer/products",
  ],
  sajid_official: ["/api/v1/me", "/api/v1/products"],
  pai_world: ["/api/v1/me", "/api/v1/products"],
  store_bat: ["/api/reseller/me", "/api/reseller/products"],
  scoopy: ["/me", "/products", "/catalog/stock"],
  prod_seller: ["/balance", "/products"],
};

/**
 * Unconditionally blocks any non-read-only or financial/purchase path.
 */
export function isAllowedReadOnlySupplierPath(
  kind: SupplierKind,
  relPath: string,
): boolean {
  if (
    !relPath.startsWith("/") ||
    relPath.includes("..") ||
    relPath.includes("?") ||
    relPath.includes("#")
  ) {
    return false;
  }
  const clean = relPath.replace(/\/+$/, "");
  const allowed = ALLOWED_READ_ONLY_PATHS[kind];
  return Boolean(allowed?.includes(clean));
}

function buildAuthHeaders(
  authMode: SupplierAuthMode,
  apiKey: string,
): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": "MulverseLocalCommerce/1.0 (read-only)",
  };
  switch (authMode) {
    case "header_x_buyer_key":
      headers["x-buyer-key"] = apiKey;
      break;
    case "header_x_reseller_key":
      headers["x-reseller-key"] = apiKey;
      break;
    case "header_x_api_key":
      headers["x-api-key"] = apiKey;
      break;
    case "header_bearer":
      headers.Authorization = `Bearer ${apiKey}`;
      break;
    case "header_bearer_or_x_api_key":
      headers.Authorization = `Bearer ${apiKey}`;
      headers["x-api-key"] = apiKey;
      break;
  }
  return headers;
}

function decString(val: unknown): string | null {
  if (typeof val === "number" && Number.isFinite(val)) return String(val);
  if (typeof val === "string") {
    const cleaned = val.trim().replace(/,/g, "");
    if (/^\d+(?:\.\d+)?$/.test(cleaned)) return cleaned;
  }
  return null;
}

function extractText(val: unknown): string | null {
  if (typeof val === "string") return val.trim() || null;
  if (val && typeof val === "object") {
    const o = val as Record<string, unknown>;
    const pick =
      o.en ??
      o.vi ??
      o.ar ??
      Object.values(o).find((v) => typeof v === "string");
    if (typeof pick === "string") return pick.trim() || null;
  }
  return null;
}

function extractList(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload))
    return payload.filter((x): x is Record<string, unknown> =>
      Boolean(x && typeof x === "object"),
    );
  if (payload && typeof payload === "object") {
    const p = payload as Record<string, unknown>;
    for (const key of ["products", "items", "services", "data"]) {
      const candidate = p[key];
      if (Array.isArray(candidate)) {
        return candidate.filter((x): x is Record<string, unknown> =>
          Boolean(x && typeof x === "object"),
        );
      }
      if (candidate && typeof candidate === "object") {
        const inner = candidate as Record<string, unknown>;
        for (const k2 of ["products", "items", "services", "data"]) {
          if (Array.isArray(inner[k2])) {
            return (inner[k2] as unknown[]).filter(
              (x): x is Record<string, unknown> =>
                Boolean(x && typeof x === "object"),
            );
          }
        }
      }
    }
  }
  return [];
}

async function safeGetJson(
  kind: SupplierKind,
  baseUrl: string,
  relPath: string,
  authMode: SupplierAuthMode,
  apiKey: string,
  timeoutMs: number,
  query?: Record<string, string>,
): Promise<
  | { ok: true; json: unknown; status: number }
  | { ok: false; status: number; error: string }
> {
  if (!isAllowedReadOnlySupplierPath(kind, relPath)) {
    return {
      ok: false,
      status: 403,
      error: `Blocked disallowed supplier path: ${relPath}`,
    };
  }
  const url = new URL(`${baseUrl.replace(/\/+$/, "")}${relPath}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      url.searchParams.set(k, v);
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(3000, timeoutMs));
  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      headers: buildAuthHeaders(authMode, apiKey),
      signal: controller.signal,
    });
    const text = await res.text();
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: `HTTP ${res.status} from ${kind}`,
      };
    }
    try {
      const json = JSON.parse(text);
      return { ok: true, json, status: res.status };
    } catch {
      return {
        ok: false,
        status: res.status,
        error: `Invalid JSON from ${kind}`,
      };
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error";
    return { ok: false, status: 0, error: msg };
  } finally {
    clearTimeout(timer);
  }
}

function parseCanbosoOffers(
  items: Record<string, unknown>[],
  fallbackCur: string,
): RawFetchedSupplierOffer[] {
  const out: RawFetchedSupplierOffer[] = [];
  for (const raw of items) {
    const id = String(
      raw.productId ?? raw.id ?? raw._id ?? raw.sku ?? "",
    ).trim();
    const name = extractText(raw.name ?? raw.title);
    if (!id || !name) continue;
    const priceObj =
      raw.price && typeof raw.price === "object"
        ? (raw.price as Record<string, unknown>)
        : null;
    const cost = priceObj
      ? decString(priceObj.amount)
      : decString(raw.price ?? raw.cost ?? raw.amount);
    if (!cost) continue;
    const cur = String(
      priceObj?.currency ?? raw.currency ?? fallbackCur,
    ).toUpperCase();
    const qtyRaw = Number(
      raw.stock ?? raw.quantity ?? raw.availableStock ?? NaN,
    );
    const hasQty = Number.isFinite(qtyRaw) && qtyRaw >= 0;
    const isAvail =
      raw.available === false || raw.inStock === false
        ? false
        : hasQty
          ? qtyRaw > 0
          : true;
    const promo = raw.promotions ?? raw.bulkDiscounts ?? raw.tiers ?? null;
    out.push({
      externalProductId: id,
      name,
      description: extractText(raw.description),
      categoryHint: extractText(raw.category),
      wholesaleCost: cost,
      wholesaleCurrency: cur,
      referenceRetailPrice: decString(
        raw.originalPrice ?? raw.compareAtPrice ?? raw.retailPrice,
      ),
      stockKind: hasQty ? "finite" : "on_demand",
      stockQuantity: hasQty ? Math.round(qtyRaw) : null,
      isAvailable: isAvail,
      durationValue: null,
      durationUnit: null,
      warrantyKind: extractText(raw.warranty),
      warrantyDays: null,
      warrantySummary: extractText(raw.warranty),
      activationMode: "unspecified",
      deliveryMode: extractText(raw.deliveryType ?? raw.type),
      pricePer: 1,
      minQuantity: Math.max(1, Number(raw.minQuantity ?? 1) || 1),
      maxQuantity: Number.isFinite(Number(raw.maxQuantity))
        ? Number(raw.maxQuantity)
        : null,
      promotionsJson: promo ? JSON.stringify(promo) : null,
      rawPayloadJson: JSON.stringify(raw),
    });
  }
  return out;
}

function parseNexaOffers(
  items: Record<string, unknown>[],
  fallbackCur: string,
): RawFetchedSupplierOffer[] {
  const out: RawFetchedSupplierOffer[] = [];
  for (const raw of items) {
    const id = String(raw.service_id ?? raw.id ?? "").trim();
    const name = extractText(raw.name);
    const cost = decString(raw.unit_price ?? raw.price);
    if (!id || !name || !cost) continue;
    const inputType = String(raw.input_type ?? "").trim();
    const isLinkBoost = inputType === "link";
    const qtyRaw =
      raw.stock !== null && raw.stock !== undefined ? Number(raw.stock) : NaN;
    const hasQty = Number.isFinite(qtyRaw) && qtyRaw >= 0;
    const activationMode: ActivationMode =
      inputType === "accounts"
        ? "account_upgrade"
        : inputType === "quantity"
          ? "instant_code"
          : "unspecified";
    out.push({
      externalProductId: id,
      name,
      description: extractText(raw.description),
      categoryHint: extractText(raw.category),
      wholesaleCost: cost,
      wholesaleCurrency: String(raw.currency ?? fallbackCur).toUpperCase(),
      referenceRetailPrice: decString(raw.retail_price ?? raw.compare_at_price),
      stockKind: hasQty ? "finite" : "on_demand",
      stockQuantity: hasQty ? Math.round(qtyRaw) : null,
      isAvailable: !isLinkBoost && (hasQty ? qtyRaw > 0 : true),
      durationValue: null,
      durationUnit: null,
      warrantyKind: null,
      warrantyDays: null,
      warrantySummary: null,
      activationMode,
      deliveryMode: inputType || null,
      pricePer: Math.max(1, Number(raw.price_per ?? 1) || 1),
      minQuantity: Math.max(1, Number(raw.min_quantity ?? 1) || 1),
      maxQuantity: Number.isFinite(Number(raw.max_quantity))
        ? Number(raw.max_quantity)
        : null,
      promotionsJson: null,
      rawPayloadJson: JSON.stringify(raw),
    });
  }
  return out;
}

function parseStoreBatOffers(
  items: Record<string, unknown>[],
): RawFetchedSupplierOffer[] {
  const out: RawFetchedSupplierOffer[] = [];
  for (const raw of items) {
    const id = String(raw.id ?? "").trim();
    const name = extractText(raw.name);
    const cost = decString(raw.price_usd ?? raw.price);
    if (!id || !name || !cost) continue;
    const deliveryType = String(raw.delivery_type ?? "").trim();
    const isTest = raw.api_test === true || deliveryType === "api_test";
    const qtyRaw =
      raw.stock !== null && raw.stock !== undefined ? Number(raw.stock) : NaN;
    const hasQty = Number.isFinite(qtyRaw) && qtyRaw >= 0;
    const warDays = Number.isFinite(Number(raw.warranty_days))
      ? Number(raw.warranty_days)
      : null;
    const tiers =
      Array.isArray(raw.price_tiers) && raw.price_tiers.length > 0
        ? JSON.stringify(raw.price_tiers)
        : null;
    out.push({
      externalProductId: id,
      name,
      description: extractText(raw.description),
      categoryHint: extractText(raw.category),
      wholesaleCost: cost,
      wholesaleCurrency: "USD",
      referenceRetailPrice: decString(raw.standard_price_usd),
      stockKind: hasQty ? "finite" : "on_demand",
      stockQuantity: hasQty ? Math.round(qtyRaw) : null,
      isAvailable: !isTest && (hasQty ? qtyRaw > 0 : true),
      durationValue: null,
      durationUnit: null,
      warrantyKind: warDays && warDays > 0 ? "full" : null,
      warrantyDays: warDays,
      warrantySummary:
        warDays && warDays > 0 ? `${warDays} days warranty` : null,
      activationMode:
        deliveryType === "stock"
          ? "instant_code"
          : deliveryType === "activation"
            ? "account_upgrade"
            : "unspecified",
      deliveryMode: deliveryType || null,
      pricePer: 1,
      minQuantity: 1,
      maxQuantity: null,
      promotionsJson: tiers,
      rawPayloadJson: JSON.stringify(raw),
      isExcluded: isTest,
      exclusionReason: isTest ? "storebat_synthetic_api_test_product" : null,
    });
  }
  return out;
}

function parseScoopyOffers(
  items: Record<string, unknown>[],
): RawFetchedSupplierOffer[] {
  const out: RawFetchedSupplierOffer[] = [];
  for (const raw of items) {
    const id = String(raw.id ?? raw.product_id ?? "").trim();
    const name = extractText(raw.name ?? raw.title);
    const cost = decString(raw.price_vnd ?? raw.price);
    if (!id || !name || !cost) continue;
    const qtyRaw = Number(raw.stock ?? 0);
    const qty = Number.isFinite(qtyRaw) ? Math.max(0, Math.round(qtyRaw)) : 0;
    const status = String(raw.stock_status ?? "").trim();
    const delivery = String(raw.delivery_mode ?? "").trim();
    const warObj =
      raw.warranty && typeof raw.warranty === "object"
        ? (raw.warranty as Record<string, unknown>)
        : null;
    out.push({
      externalProductId: id,
      name,
      description: extractText(raw.description),
      categoryHint: extractText(raw.category),
      wholesaleCost: cost,
      wholesaleCurrency: String(raw.currency ?? "VND").toUpperCase(),
      referenceRetailPrice: decString(raw.retail_price_vnd),
      stockKind: "finite",
      stockQuantity: qty,
      isAvailable: qty > 0 && status !== "sold_out" && status !== "updating",
      durationValue: null,
      durationUnit: null,
      warrantyKind: extractText(warObj?.mode),
      warrantyDays: Number.isFinite(Number(warObj?.days))
        ? Number(warObj?.days)
        : null,
      warrantySummary: extractText(warObj?.summary ?? warObj?.mode),
      activationMode:
        delivery === "stock"
          ? "instant_code"
          : delivery === "account_upgrade"
            ? "account_upgrade"
            : delivery === "email_service"
              ? "email_service"
              : delivery === "code_service"
                ? "token_topup"
                : "unspecified",
      deliveryMode: delivery || null,
      pricePer: 1,
      minQuantity: 1,
      maxQuantity: null,
      promotionsJson: null,
      rawPayloadJson: JSON.stringify(raw),
    });
  }
  return out;
}

function parseProdSellerOffers(
  items: Record<string, unknown>[],
): RawFetchedSupplierOffer[] {
  const out: RawFetchedSupplierOffer[] = [];
  for (const raw of items) {
    const id = String(raw.id ?? "").trim();
    const name = extractText(raw.name);
    const cost = decString(raw.price);
    if (!id || !name || !cost) continue;
    const inStock = raw.inStock === true;
    const requiresEmail = raw.requiresEmailActivation === true;
    const deliveryObj =
      raw.delivery && typeof raw.delivery === "object"
        ? (raw.delivery as Record<string, unknown>)
        : null;
    const deliveryType = extractText(deliveryObj?.type);
    out.push({
      externalProductId: id,
      name,
      description: extractText(raw.description),
      categoryHint: extractText(raw.category),
      wholesaleCost: cost,
      wholesaleCurrency: "USDT",
      referenceRetailPrice: decString(raw.publicPrice),
      stockKind: "on_demand",
      stockQuantity: null,
      isAvailable: inStock,
      durationValue: null,
      durationUnit: null,
      warrantyKind: null,
      warrantyDays: null,
      warrantySummary: null,
      activationMode: requiresEmail
        ? "email_service"
        : deliveryType === "instant"
          ? "instant_code"
          : "manual",
      deliveryMode: deliveryType,
      pricePer: 1,
      minQuantity: 1,
      maxQuantity: null,
      promotionsJson: null,
      rawPayloadJson: JSON.stringify(raw),
    });
  }
  return out;
}

/**
 * Fetches live balance + catalog offers from any of the 6 active Mulverse suppliers
 * strictly via read-only GET endpoints.
 */
export async function fetchLiveSupplierCatalog(
  account: LocalSupplierConfig,
  apiKey: string,
): Promise<SupplierFetchResult> {
  const started = Date.now();
  let walletBalance: string | null = null;
  let walletCurrency: string | null = account.defaultCurrency;

  const balancePath: Record<string, string> = {
    canboso: "/api/v2/telegram-buyer/balance",
    sajid_official: "/api/v1/me",
    pai_world: "/api/v1/me",
    store_bat: "/api/reseller/me",
    scoopy: "/me",
    prod_seller: "/balance",
  };
  const productsPath: Record<string, string> = {
    canboso: "/api/v2/telegram-buyer/products",
    sajid_official: "/api/v1/products",
    pai_world: "/api/v1/products",
    store_bat: "/api/reseller/products",
    scoopy: "/products",
    prod_seller: "/products",
  };

  const bPath = balancePath[account.supplierKind];
  const pPath = productsPath[account.supplierKind];
  if (!bPath || !pPath) {
    return {
      ok: false,
      offers: [],
      walletBalance: null,
      walletCurrency: null,
      latencyMs: Date.now() - started,
      pagesFetched: 0,
      error: `Unsupported local supplier kind: ${account.supplierKind}`,
    };
  }

  // 1. Optional read-only balance check
  const balRes = await safeGetJson(
    account.supplierKind,
    account.baseUrl,
    bPath,
    account.authMode,
    apiKey,
    account.timeoutMs,
  );
  if (balRes.ok && balRes.json && typeof balRes.json === "object") {
    const bObj = (balRes.json as Record<string, unknown>).data ?? balRes.json;
    if (bObj && typeof bObj === "object") {
      const rec = bObj as Record<string, unknown>;
      walletBalance = decString(
        rec.balance ?? rec.wallet_balance ?? rec.balance_vnd,
      );
      if (typeof rec.currency === "string" && rec.currency.trim()) {
        walletCurrency = rec.currency.trim().toUpperCase();
      }
    }
  } else if (balRes.status === 401 || balRes.status === 403) {
    return {
      ok: false,
      offers: [],
      walletBalance: null,
      walletCurrency: null,
      latencyMs: Date.now() - started,
      pagesFetched: 0,
      error: `Authentication failed (${balRes.status}) — verify API key for ${account.accountLabel}`,
    };
  }

  // 2. Read-only product catalog fetch
  const prodRes = await safeGetJson(
    account.supplierKind,
    account.baseUrl,
    pPath,
    account.authMode,
    apiKey,
    account.timeoutMs,
  );
  if (!prodRes.ok) {
    return {
      ok: false,
      offers: [],
      walletBalance,
      walletCurrency,
      latencyMs: Date.now() - started,
      pagesFetched: 0,
      error: prodRes.error,
    };
  }

  const rawItems = extractList(prodRes.json);
  let offers: RawFetchedSupplierOffer[];
  switch (account.supplierKind) {
    case "canboso":
      offers = parseCanbosoOffers(rawItems, account.defaultCurrency);
      break;
    case "sajid_official":
    case "pai_world":
      offers = parseNexaOffers(rawItems, account.defaultCurrency);
      break;
    case "store_bat":
      offers = parseStoreBatOffers(rawItems);
      break;
    case "scoopy":
      offers = parseScoopyOffers(rawItems);
      break;
    case "prod_seller":
      offers = parseProdSellerOffers(rawItems);
      break;
    default:
      offers = [];
  }

  return {
    ok: true,
    offers,
    walletBalance,
    walletCurrency,
    latencyMs: Date.now() - started,
    pagesFetched: 1,
  };
}
