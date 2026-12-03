import type {
  CanbosoProductsResponse,
  CanbosoPurchaseRequest,
  CanbosoPurchaseResponse,
  CanbosoRawProduct,
} from "./types.js";

const DEFAULT_CANBOSO_BASE_URL = "https://canboso.com";

export type CanbosoClientOptions = {
  apiKey?: string;
  baseUrl?: string;
  timeoutMs?: number;
  fetchFn?: typeof fetch;
  env?: Record<string, string | undefined>;
};

export class CanbosoApiError extends Error {
  readonly status: number;
  readonly endpoint: string;

  constructor(message: string, status: number, endpoint: string) {
    super(message);
    this.name = "CanbosoApiError";
    this.status = status;
    this.endpoint = endpoint;
  }
}

export function resolveCanbosoCredentials(
  options: CanbosoClientOptions = {},
): { apiKey: string; baseUrl: string } | undefined {
  const env = options.env ?? process.env;
  const apiKey = (options.apiKey ?? env.CANBOSO_API_KEY)?.trim();
  if (!apiKey) return undefined;

  const rawBase = (options.baseUrl ?? env.CANBOSO_API_BASE_URL)?.trim();
  const baseUrl = (rawBase || DEFAULT_CANBOSO_BASE_URL).replace(/\/+$/, "");
  return { apiKey, baseUrl };
}

export function extractCanbosoProducts(
  payload: CanbosoProductsResponse,
): CanbosoRawProduct[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.products)) return payload.products;
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.data)) return payload.data;
  if (payload.data && typeof payload.data === "object") {
    if (Array.isArray(payload.data.products)) return payload.data.products;
    if (Array.isArray(payload.data.items)) return payload.data.items;
  }
  return [];
}

function buildHeaders(apiKey: string): HeadersInit {
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    "x-buyer-key": apiKey,
  };
}

export async function fetchCanbosoProducts(
  options: CanbosoClientOptions = {},
): Promise<CanbosoRawProduct[]> {
  const creds = resolveCanbosoCredentials(options);
  if (!creds) {
    throw new Error("CANBOSO_API_KEY is not configured.");
  }

  const endpoint = "/api/v2/telegram-buyer/products";
  const url = `${creds.baseUrl}${endpoint}?key=${encodeURIComponent(creds.apiKey)}`;
  const fetchImpl = options.fetchFn ?? fetch;
  const timeoutMs = options.timeoutMs ?? 8_000;

  const response = await fetchImpl(url, {
    method: "GET",
    headers: buildHeaders(creds.apiKey),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new CanbosoApiError(
      `Canboso products request failed with status ${response.status}`,
      response.status,
      endpoint,
    );
  }

  const json = (await response.json()) as CanbosoProductsResponse;
  return extractCanbosoProducts(json);
}

export async function purchaseCanbosoProduct(
  request: CanbosoPurchaseRequest,
  options: CanbosoClientOptions = {},
): Promise<CanbosoPurchaseResponse> {
  const creds = resolveCanbosoCredentials(options);
  if (!creds) {
    throw new Error("CANBOSO_API_KEY is not configured.");
  }

  const endpoint = "/api/v2/telegram-buyer/purchase";
  const url = `${creds.baseUrl}${endpoint}?key=${encodeURIComponent(creds.apiKey)}`;
  const fetchImpl = options.fetchFn ?? fetch;
  const timeoutMs = options.timeoutMs ?? 10_000;

  const response = await fetchImpl(url, {
    method: "POST",
    headers: buildHeaders(creds.apiKey),
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new CanbosoApiError(
      `Canboso purchase request failed with status ${response.status}`,
      response.status,
      endpoint,
    );
  }

  return (await response.json()) as CanbosoPurchaseResponse;
}
