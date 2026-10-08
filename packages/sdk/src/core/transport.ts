import {
  ConflictError,
  ForbiddenError,
  MulverseApiError,
  NetworkTimeoutError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "./errors";

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  timeoutMs?: number;
  retries?: number;
  signal?: AbortSignal;
}

export type AuthProvider = string | (() => string | null | Promise<string | null>);

export interface MulverseTransportConfig {
  baseUrl: string;
  apiKey?: AuthProvider;
  bearerToken?: AuthProvider;
  headers?: Record<string, string>;
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
  onRequest?: (req: Request) => Request | Promise<Request>;
  onResponse?: (res: Response) => Response | Promise<Response>;
  onError?: (err: MulverseApiError) => void | Promise<void>;
  fetch?: typeof fetch;
}

export class HttpTransport {
  private readonly baseUrl: string;
  private readonly apiKey?: AuthProvider;
  private readonly bearerToken?: AuthProvider;
  private readonly defaultHeaders: Record<string, string>;
  private readonly timeoutMs: number;
  private readonly retries: number;
  private readonly retryDelayMs: number;
  private readonly onRequest?: (req: Request) => Request | Promise<Request>;
  private readonly onResponse?: (res: Response) => Response | Promise<Response>;
  private readonly onError?: (err: MulverseApiError) => void | Promise<void>;
  private readonly fetchImpl: typeof fetch;

  constructor(config: MulverseTransportConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
    this.apiKey = config.apiKey;
    this.bearerToken = config.bearerToken;
    this.defaultHeaders = {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Mulverse-Client": "mulverse-sdk-js/1.0.0",
      ...(config.headers || {}),
    };
    this.timeoutMs = config.timeoutMs ?? 30000;
    this.retries = config.retries ?? 3;
    this.retryDelayMs = config.retryDelayMs ?? 500;
    this.onRequest = config.onRequest;
    this.onResponse = config.onResponse;
    this.onError = config.onError;
    this.fetchImpl = config.fetch ?? (globalThis.fetch ? globalThis.fetch.bind(globalThis) : fetch);
  }

  private async resolveAuth(auth?: AuthProvider): Promise<string | null> {
    if (!auth) return null;
    if (typeof auth === "function") {
      return await auth();
    }
    return auth;
  }

  private buildUrl(path: string, query?: Record<string, string | number | boolean | undefined | null>): string {
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${cleanPath}`);

    if (query) {
      for (const [key, val] of Object.entries(query)) {
        if (val !== undefined && val !== null) {
          url.searchParams.append(key, String(val));
        }
      }
    }

    return url.toString();
  }

  private async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  public async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const method = options.method || "GET";
    const url = this.buildUrl(path, options.query);
    const maxRetries = options.retries ?? this.retries;
    const timeout = options.timeoutMs ?? this.timeoutMs;

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      try {
        const headers: Record<string, string> = {
          ...this.defaultHeaders,
          "X-Request-Id": crypto.randomUUID ? crypto.randomUUID() : `req_${Date.now()}_${Math.random()}`,
          ...(options.headers || {}),
        };

        // Authentication Header Injection
        const token = await this.resolveAuth(this.bearerToken);
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }

        const apiKey = await this.resolveAuth(this.apiKey);
        if (apiKey) {
          headers["X-Api-Key"] = apiKey;
        }

        let requestInit: RequestInit = {
          method,
          headers,
          signal: options.signal
            ? AbortSignal.any([options.signal, controller.signal])
            : controller.signal,
        };

        if (options.body !== undefined && method !== "GET") {
          requestInit.body = JSON.stringify(options.body);
        }

        let req = new Request(url, requestInit);
        if (this.onRequest) {
          req = await this.onRequest(req);
        }

        let res = await this.fetchImpl(req);
        if (this.onResponse) {
          res = await this.onResponse(res);
        }

        clearTimeout(timeoutId);

        if (res.ok) {
          if (res.status === 204) {
            return undefined as unknown as T;
          }
          const data = await res.json();
          return data as T;
        }

        // Parse Error response
        let errorBody: { error?: { code?: string; message?: string } } = {};
        try {
          errorBody = await res.json();
        } catch {
          // Non-JSON error body
        }

        const message = errorBody.error?.message || `HTTP ${res.status} ${res.statusText}`;
        const code = errorBody.error?.code || "HTTP_ERROR";

        let error: MulverseApiError;
        switch (res.status) {
          case 400:
            error = new ValidationError(message, errorBody);
            break;
          case 401:
            error = new UnauthorizedError(message, errorBody);
            break;
          case 403:
            error = new ForbiddenError(message, errorBody);
            break;
          case 404:
            error = new NotFoundError(message, errorBody);
            break;
          case 409:
            error = new ConflictError(message, errorBody);
            break;
          default:
            error = new MulverseApiError(message, res.status, code, errorBody);
        }

        // Retry on 429 (rate-limit) or 502/503/504 server errors
        if ((res.status === 429 || res.status >= 502) && attempt < maxRetries) {
          const jitter = Math.random() * 200;
          const delay = this.retryDelayMs * Math.pow(2, attempt) + jitter;
          await this.sleep(delay);
          continue;
        }

        if (this.onError) {
          await this.onError(error);
        }
        throw error;
      } catch (err: unknown) {
        clearTimeout(timeoutId);

        if (err instanceof MulverseApiError) {
          throw err;
        }

        if (err instanceof Error && (err.name === "AbortError" || err.message.includes("abort"))) {
          const timeoutErr = new NetworkTimeoutError(`Request timed out after ${timeout}ms`);
          if (this.onError) await this.onError(timeoutErr);
          throw timeoutErr;
        }

        lastError = err as Error;

        // Transient network error retry
        if (attempt < maxRetries) {
          const jitter = Math.random() * 200;
          const delay = this.retryDelayMs * Math.pow(2, attempt) + jitter;
          await this.sleep(delay);
          continue;
        }
      }
    }

    const finalError = new MulverseApiError(
      lastError?.message || "Network request failed after retries",
      0,
      "NETWORK_ERROR",
      lastError
    );
    if (this.onError) await this.onError(finalError);
    throw finalError;
  }
}
