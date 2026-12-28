import { createHash } from "node:crypto";
import type {
  ActivationMode,
  LiveSupplierAccount,
  RawFetchedSupplierOffer,
  SupplierAuthMode,
  SupplierFetchResult,
  SupplierKind,
} from "./types.js";

export const DEFAULT_SUPPLIER_ACCOUNTS: readonly LiveSupplierAccount[] = [
  {
    id: "acc-canboso-1",
    supplierKind: "canboso",
    accountLabel: "Canboso Account 1",
    baseUrl: "https://canboso.com",
    authMode: "header_x_buyer_key",
    defaultCurrency: "VND",
    envKeyName: "CANBOSO_ACCOUNT_1_KEY",
    fallbackEnvKeyName: "CANBOSO_API_KEY",
  },
  {
    id: "acc-canboso-2",
    supplierKind: "canboso",
    accountLabel: "Canboso Account 2",
    baseUrl: "https://canboso.com",
    authMode: "header_x_buyer_key",
    defaultCurrency: "USD",
    envKeyName: "CANBOSO_ACCOUNT_2_KEY",
  },
  // {
  //   id: "acc-canboso-3",
  //   supplierKind: "canboso",
  //   accountLabel: "Canboso Account 3",
  //   baseUrl: "https://canboso.com",
  //   authMode: "header_x_buyer_key",
  //   defaultCurrency: "VND",
  //   envKeyName: "CANBOSO_ACCOUNT_3_KEY",
  // },
  // {
  //   id: "acc-canboso-4",
  //   supplierKind: "canboso",
  //   accountLabel: "Canboso Account 4",
  //   baseUrl: "https://canboso.com",
  //   authMode: "header_x_buyer_key",
  //   defaultCurrency: "USD",
  //   envKeyName: "CANBOSO_ACCOUNT_4_KEY",
  // },
  // {
  //   id: "acc-sajid",
  //   supplierKind: "sajid_official",
  //   accountLabel: "Sajid Official",
  //   baseUrl: "https://sajidofficial.com",
  //   authMode: "header_x_api_key",
  //   defaultCurrency: "USD",
  //   envKeyName: "SAJID_OFFICIAL_KEY",
  // },
  {
    id: "acc-storebat",
    supplierKind: "store_bat",
    accountLabel: "StoreBat",
    baseUrl: "https://storebat.sarl",
    authMode: "header_x_reseller_key",
    defaultCurrency: "USD",
    envKeyName: "STOREBAT_KEY",
  },
  // {
  //   id: "acc-scoopy",
  //   supplierKind: "scoopy",
  //   accountLabel: "Scoopy",
  //   baseUrl: "https://scoopyvn.shop/api/shop/v1",
  //   authMode: "header_bearer_or_x_api_key",
  //   defaultCurrency: "VND",
  //   envKeyName: "SCOOPY_KEY",
  // },
  // {
  //   id: "acc-pai-world",
  //   supplierKind: "pai_world",
  //   accountLabel: "P-AI World",
  //   baseUrl: "https://p-ai.world",
  //   authMode: "header_x_api_key",
  //   defaultCurrency: "USD",
  //   envKeyName: "PAI_WORLD_KEY",
  // },
  // {
  //   id: "acc-prodseller",
  //   supplierKind: "prod_seller",
  //   accountLabel: "ProdSeller",
  //   baseUrl: "https://prodseller.com/v1",
  //   authMode: "header_x_api_key",
  //   defaultCurrency: "USDT",
  //   envKeyName: "PRODSELLER_KEY",
  // },
  // {
  //   id: "acc-aitoolify",
  //   supplierKind: "ai_toolify",
  //   accountLabel: "AIToolify Studio",
  //   baseUrl: "https://bot.aitoolifystudio.io/api/reseller/v1",
  //   authMode: "header_bearer_or_x_api_key",
  //   defaultCurrency: "USDT",
  //   envKeyName: "AITOOLIFY_KEY",
  // },
];

const ALLOWED_READ_ONLY_PRODUCTS_PATH: Record<SupplierKind, string> = {
  canboso: "/api/v2/telegram-buyer/products",
  sajid_official: "/api/v1/products",
  pai_world: "/api/v1/products",
  store_bat: "/api/reseller/products",
  scoopy: "/products",
  prod_seller: "/products",
  ai_toolify: "/products",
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
  return ALLOWED_READ_ONLY_PRODUCTS_PATH[kind] === clean;
}

export function resolveConfiguredSupplierAccounts(
  env: Record<string, string | undefined> = process.env,
): Array<{ account: LiveSupplierAccount; apiKey: string }> {
  const configured: Array<{ account: LiveSupplierAccount; apiKey: string }> =
    [];
  const seen = new Set<string>();
  for (const account of DEFAULT_SUPPLIER_ACCOUNTS) {
    const primary = env[account.envKeyName]?.trim();
    const fallback = account.fallbackEnvKeyName
      ? env[account.fallbackEnvKeyName]?.trim()
      : undefined;
    const apiKey = primary || fallback;
    if (!apiKey) continue;
    // Multiple account slots can point to the same supplier login.
    const identity = supplierCredentialKey(account.supplierKind, apiKey);
    if (!seen.has(identity)) {
      seen.add(identity);
      configured.push({ account, apiKey });
    }
  }
  return configured;
}

export function supplierCredentialKey(
  accountId: string,
  apiKey: string,
): string {
  const fingerprint = createHash("sha256").update(apiKey).digest("hex");
  return `${accountId}:${fingerprint}`;
}

function buildAuthHeaders(
  authMode: SupplierAuthMode,
  apiKey: string,
): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": "MulverseStoreSync/1.0 (read-only)",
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
    for (const text of [o.en, o.vi, o.ar, ...Object.values(o)]) {
      if (typeof text === "string" && text.trim()) return text.trim();
    }
  }
  return null;
}

function productId(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value))
      return String(value);
  }
  return null;
}

// Empty price columns may accompany a valid secondary field. Never override an
// explicit nonempty value (including zero or malformed pricing) with retail.
function firstPrice(...values: unknown[]): string | null {
  for (const value of values) {
    if (value == null || (typeof value === "string" && !value.trim())) continue;
    const price = decString(value);
    return price && Number.isFinite(Number(price)) && Number(price) > 0
      ? price
      : null;
  }
  return null;
}

function extractList(payload: unknown): unknown[] | null {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return null;
  const root = payload as Record<string, unknown>;
  if (root.success === false || root.ok === false) return null;
  const fields = ["products", "items", "services", "data"];
  for (const field of fields) {
    const candidate = root[field];
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === "object") {
      const inner = candidate as Record<string, unknown>;
      if (inner.success === false || inner.ok === false) return null;
      for (const key of fields) {
        if (Array.isArray(inner[key])) return inner[key];
      }
    }
  }
  return null;
}

function parseCanbosoOffers(
  items: Record<string, unknown>[],
  fallbackCur: string,
): RawFetchedSupplierOffer[] {
  const out: RawFetchedSupplierOffer[] = [];
  for (const raw of items) {
    const id = productId(raw.productId, raw.id, raw._id, raw.sku);
    const name = extractText(raw.name) ?? extractText(raw.title);
    if (!id || !name) continue;
    const priceObj =
      raw.price && typeof raw.price === "object"
        ? (raw.price as Record<string, unknown>)
        : null;
    const cost = priceObj
      ? firstPrice(priceObj.amount)
      : firstPrice(raw.price, raw.cost, raw.amount);
    if (!cost) continue;
    const cur = (
      extractText(priceObj?.currency) ??
      extractText(raw.currency) ??
      fallbackCur
    ).toUpperCase();
    const qtyObj =
      raw.availability && typeof raw.availability === "object"
        ? (raw.availability as Record<string, unknown>)
        : null;
    const qtyRaw = Number(
      qtyObj?.available ??
        raw.stock ??
        raw.quantity ??
        raw.availableStock ??
        Number.NaN,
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
      stockQuantity: hasQty ? Math.floor(qtyRaw) : null,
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
      maxQuantity:
        raw.maxQuantity != null && Number.isFinite(Number(raw.maxQuantity))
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
    const id = productId(raw.service_id, raw.id);
    const name = extractText(raw.name);
    const cost = firstPrice(raw.unit_price, raw.price);
    if (!id || !name || !cost) continue;
    const inputType = String(raw.input_type ?? "").trim();
    const isLinkBoost = inputType === "link";
    const qtyRaw =
      raw.stock !== null && raw.stock !== undefined
        ? Number(raw.stock)
        : Number.NaN;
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
      stockQuantity: hasQty ? Math.floor(qtyRaw) : null,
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
      maxQuantity:
        raw.max_quantity != null && Number.isFinite(Number(raw.max_quantity))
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
    const id = productId(raw.id);
    const name = extractText(raw.name);
    const cost = firstPrice(raw.price_usd, raw.price);
    if (!id || !name || !cost) continue;
    const deliveryType = String(raw.delivery_type ?? "").trim();
    const isTest = raw.api_test === true || deliveryType === "api_test";
    const qtyRaw =
      raw.stock !== null && raw.stock !== undefined
        ? Number(raw.stock)
        : Number.NaN;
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
      stockQuantity: hasQty ? Math.floor(qtyRaw) : null,
      isAvailable: !isTest && (hasQty ? qtyRaw > 0 : true),
      durationValue: null,
      durationUnit: null,
      warrantyKind: warDays && warDays > 0 ? "full" : null,
      warrantyDays: warDays,
      warrantySummary:
        warDays && warDays > 0 ? `${warDays} days warranty` : null,
      activationMode:
        deliveryType === "activation" ? "account_upgrade" : "unspecified",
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
    const id = productId(raw.id, raw.product_id);
    const name = extractText(raw.name) ?? extractText(raw.title);
    const cost = firstPrice(raw.price_vnd, raw.price);
    if (!id || !name || !cost) continue;
    const qtyRaw = Number(raw.stock ?? 0);
    const qty = Number.isFinite(qtyRaw) ? Math.max(0, Math.floor(qtyRaw)) : 0;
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
    const id = productId(raw.id);
    const name = extractText(raw.name);
    const cost = firstPrice(raw.price);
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
      activationMode: requiresEmail ? "email_service" : "manual",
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

function parseAiToolifyOffers(
  items: Record<string, unknown>[],
): RawFetchedSupplierOffer[] {
  const out: RawFetchedSupplierOffer[] = [];
  for (const raw of items) {
    const id = productId(raw.id);
    const name = extractText(raw.name);
    const cost = firstPrice(raw.your_cost, raw.cost, raw.price, raw.price_usdt);
    if (!id || !name || !cost) continue;
    const isUnlimited = raw.is_unlimited === true;
    const qtyVal = raw.stock_quantity ?? raw.stock ?? raw.quantity;
    const qtyRaw =
      qtyVal !== null && qtyVal !== undefined ? Number(qtyVal) : Number.NaN;
    const hasQty = Number.isFinite(qtyRaw) && qtyRaw >= 0;
    const requiresEmail = raw.requires_email === true;
    const ptype = extractText(raw.type);
    const activationMode: ActivationMode = requiresEmail
      ? "email_service"
      : ptype === "slot"
        ? "slot"
        : "unspecified";
    out.push({
      externalProductId: id,
      name,
      description: extractText(raw.description),
      categoryHint: ptype,
      wholesaleCost: cost,
      wholesaleCurrency: "USDT",
      referenceRetailPrice: decString(raw.price_usdt),
      stockKind: isUnlimited ? "unlimited" : hasQty ? "finite" : "on_demand",
      stockQuantity: isUnlimited
        ? null
        : hasQty
          ? Math.max(0, Math.floor(qtyRaw))
          : null,
      isAvailable: isUnlimited || (hasQty ? qtyRaw > 0 : false),
      durationValue: null,
      durationUnit: null,
      warrantyKind: null,
      warrantyDays: null,
      warrantySummary: null,
      activationMode,
      deliveryMode: ptype,
      pricePer: 1,
      minQuantity: 1,
      maxQuantity: null,
      promotionsJson: null,
      rawPayloadJson: JSON.stringify(raw),
    });
  }
  return out;
}

const CIRCUIT_COOLDOWN_MS = 2 * 60_000;
const CIRCUIT_FAILURE_THRESHOLD = 3;
const RETRYABLE_HTTP_STATUSES = new Set([408, 429, 500, 502, 503, 504]);

type CircuitEntry = {
  consecutiveFailures: number;
  openUntil: number;
  lastError?: string;
};

const supplierCircuits = new Map<string, CircuitEntry>();

export function clearSupplierCircuitBreaker(): void {
  supplierCircuits.clear();
}

export function isSupplierCircuitOpen(
  accountId: string,
  now = Date.now(),
): boolean {
  for (const [slot, entry] of supplierCircuits) {
    if (slot.startsWith(`${accountId}:`) && entry.openUntil > now) return true;
  }
  return false;
}

function recordSupplierSuccess(accountId: string): void {
  supplierCircuits.delete(accountId);
}

function recordSupplierFailure(
  accountId: string,
  error: string,
  immediateTrip = false,
): void {
  const prev = supplierCircuits.get(accountId);
  const consecutiveFailures = (prev?.consecutiveFailures ?? 0) + 1;
  const shouldOpen =
    immediateTrip || consecutiveFailures >= CIRCUIT_FAILURE_THRESHOLD;
  supplierCircuits.set(accountId, {
    consecutiveFailures,
    openUntil: shouldOpen ? Date.now() + CIRCUIT_COOLDOWN_MS : 0,
    lastError: error,
  });
}

/**
 * Fetches live product catalog offers from a supplier strictly via its whitelisted read-only GET endpoint.
 * Never sends credentials in query strings and never touches balance/order/financial endpoints.
 * Includes an automatic per-supplier circuit breaker so failing/unauthorized suppliers do not stall sync.
 */
export async function fetchLiveSupplierProducts(options: {
  account: LiveSupplierAccount;
  apiKey: string;
  timeoutMs?: number;
  maxRetries?: number;
  fetchImpl?: typeof fetch;
}): Promise<SupplierFetchResult & { receivedCount?: number }> {
  const started = Date.now();
  const { account, apiKey } = options;

  const slot = supplierCredentialKey(account.id, apiKey);
  const circuit = supplierCircuits.get(slot);
  if (circuit && circuit.openUntil > started) {
    return {
      accountId: account.id,
      supplierKind: account.supplierKind,
      ok: false,
      offers: [],
      latencyMs: 0,
      error:
        circuit.lastError?.startsWith("HTTP 401") ||
        circuit.lastError?.startsWith("HTTP 403")
          ? circuit.lastError
          : "Circuit open",
    };
  }

  const relPath = ALLOWED_READ_ONLY_PRODUCTS_PATH[account.supplierKind];
  if (!isAllowedReadOnlySupplierPath(account.supplierKind, relPath)) {
    return {
      accountId: account.id,
      supplierKind: account.supplierKind,
      ok: false,
      offers: [],
      latencyMs: Date.now() - started,
      error: `Blocked disallowed supplier path: ${relPath}`,
    };
  }

  const url = `${account.baseUrl.replace(/\/+$/, "")}${relPath}`;
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = Math.max(1, options.timeoutMs ?? 9_500);
  const deadline = started + timeoutMs;
  const maxAttempts = 1 + Math.max(0, options.maxRetries ?? 1);
  let lastError = "Network error";
  let receivedCount: number | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    // Retries share a single budget, including response body consumption.
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      lastError = `Timeout after ${timeoutMs}ms`;
      break;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), remaining);

    try {
      const res = await fetchFn(url, {
        method: "GET",
        headers: buildAuthHeaders(account.authMode, apiKey),
        signal: controller.signal,
        redirect: "error",
      });

      if (!res.ok) {
        lastError = `HTTP ${res.status} from ${account.supplierKind}`;
        await res.body?.cancel().catch(() => undefined);
        if (
          RETRYABLE_HTTP_STATUSES.has(res.status) &&
          attempt < maxAttempts &&
          deadline - Date.now() > 250
        ) {
          await new Promise((resolve) => setTimeout(resolve, 250));
          continue;
        }
        // Only trip circuit immediately on 401 (invalid API key). Transient 403/5xx
        // requires consecutive failures so temporary WAF/edge blips recover quickly.
        recordSupplierFailure(slot, lastError, res.status === 401);
        return {
          accountId: account.id,
          supplierKind: account.supplierKind,
          ok: false,
          offers: [],
          latencyMs: Date.now() - started,
          error: lastError,
        };
      }

      const payload = (await res.json()) as unknown;
      const rows = extractList(payload);
      if (!rows) throw new Error("Invalid supplier catalog");
      receivedCount = rows.length;
      const rawItems = rows.filter((item): item is Record<string, unknown> =>
        Boolean(item && typeof item === "object" && !Array.isArray(item)),
      );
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
        case "ai_toolify":
          offers = parseAiToolifyOffers(rawItems);
          break;
        default:
          offers = [];
      }

      if (rows.length && !offers.length) {
        throw new Error("Invalid supplier catalog");
      }
      recordSupplierSuccess(slot);
      return {
        accountId: account.id,
        supplierKind: account.supplierKind,
        ok: true,
        receivedCount,
        offers,
        latencyMs: Date.now() - started,
      };
    } catch (err) {
      const timedOut =
        controller.signal.aborted ||
        (err instanceof Error && err.name === "AbortError");
      const malformed =
        err instanceof SyntaxError ||
        (err instanceof Error && err.message === "Invalid supplier catalog");
      lastError = timedOut
        ? `Timeout after ${timeoutMs}ms`
        : malformed
          ? "Invalid supplier catalog"
          : "Network error";
      if (
        !timedOut &&
        !malformed &&
        attempt < maxAttempts &&
        deadline - Date.now() > 250
      ) {
        await new Promise((resolve) => setTimeout(resolve, 250));
        continue;
      }
      recordSupplierFailure(slot, lastError, false);
      return {
        accountId: account.id,
        supplierKind: account.supplierKind,
        ok: false,
        offers: [],
        receivedCount,
        latencyMs: Date.now() - started,
        error: lastError,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  recordSupplierFailure(slot, lastError, false);
  return {
    accountId: account.id,
    supplierKind: account.supplierKind,
    ok: false,
    offers: [],
    latencyMs: Date.now() - started,
    error: lastError,
  };
}
