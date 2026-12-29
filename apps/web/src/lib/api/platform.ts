import type {
  EditorialPost,
  EditorialPostSummary,
  JobPosting,
  MediaAsset,
  MediaCategory,
  MediaTag,
  PaginatedEditorialPostsResponse,
} from "@mulverse/sdk";

export type EditorialBlock =
  | { id: string; type: "paragraph"; text: string }
  | { id: string; type: "heading"; level: 2 | 3; text: string }
  | { id: string; type: "quote"; text: string; attribution?: string }
  | {
      id: string;
      type: "callout";
      title?: string;
      text: string;
      tone?: "info" | "accent" | "warning";
    }
  | { id: string; type: "code"; language: string; code: string }
  | { id: string; type: "image"; url: string; alt: string; caption?: string }
  | { id: string; type: "video"; url: string; caption?: string }
  | { id: string; type: "product_card"; productSlug: string; note?: string }
  | { id: string; type: "experiment_embed"; slug: string; title?: string; note?: string }
  | { id: string; type: "divider" };

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "https://api.mulverse.com"
).replace(/\/+$/, "");

const CACHE_TTL_MS = 60_000;
const responseCache = new Map<string, { expiresAt: number; data: unknown }>();
const inFlightRequests = new Map<string, Promise<unknown>>();

export function isVideoMediaUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const clean = url.split(/[?#]/)[0]?.toLowerCase() ?? "";
  return (
    clean.endsWith(".mp4") ||
    clean.endsWith(".webm") ||
    clean.endsWith(".mov") ||
    clean.endsWith(".m4v")
  );
}

async function fetchJson<T>(
  path: string,
  emptyValue: T,
  fetchFn: typeof fetch = fetch,
): Promise<T> {
  const now = Date.now();
  const cached = responseCache.get(path);
  if (cached && cached.expiresAt > now) {
    return cached.data as T;
  }

  const pending = inFlightRequests.get(path);
  if (pending) {
    return (await pending) as T;
  }

  const requestPromise = (async () => {
    try {
      const res = await fetchFn(`${API_BASE}/api/v1/public${path}`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return emptyValue;
      const data = (await res.json()) as T;
      responseCache.set(path, { expiresAt: Date.now() + CACHE_TTL_MS, data });
      return data;
    } catch {
      return emptyValue;
    } finally {
      inFlightRequests.delete(path);
    }
  })();

  inFlightRequests.set(path, requestPromise);
  return requestPromise;
}

export async function getPublicCategories(
  fetchFn: typeof fetch = fetch,
): Promise<MediaCategory[]> {
  return fetchJson<MediaCategory[]>("/media/categories", [], fetchFn);
}

export async function getPublicTags(
  fetchFn: typeof fetch = fetch,
): Promise<MediaTag[]> {
  return fetchJson<MediaTag[]>("/media/tags", [], fetchFn);
}

export async function getPublicPosts(params?: {
  category?: string;
  post_type?: string;
  tag?: string;
  search?: string;
}): Promise<EditorialPost[]> {
  const qs = new URLSearchParams();
  if (params?.category) qs.set("category", params.category);
  if (params?.post_type) qs.set("post_type", params.post_type);
  if (params?.tag) qs.set("tag", params.tag);
  if (params?.search) qs.set("search", params.search);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return fetchJson<EditorialPost[]>(`/media/posts${suffix}`, []);
}

export async function getPublicPostsPaginated(
  params?: {
    category?: string;
    post_type?: string;
    tag?: string;
    search?: string;
    sort?: "newest" | "oldest";
    page?: number;
    per_page?: number;
  },
  fetchFn: typeof fetch = fetch,
): Promise<PaginatedEditorialPostsResponse> {
  const qs = new URLSearchParams();
  if (params?.category) qs.set("category", params.category);
  if (params?.post_type) qs.set("post_type", params.post_type);
  if (params?.tag) qs.set("tag", params.tag);
  if (params?.search) qs.set("search", params.search);
  if (params?.sort) qs.set("sort", params.sort);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.per_page) qs.set("per_page", String(params.per_page));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return fetchJson<PaginatedEditorialPostsResponse>(
    `/media/posts/paginated${suffix}`,
    {
      items: [],
      total: 0,
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 12,
      total_pages: 0,
      has_next: false,
    },
    fetchFn,
  );
}

export type { EditorialPostSummary, PaginatedEditorialPostsResponse };

export async function getPublicPostBySlug(
  slug: string,
  fetchFn: typeof fetch = fetch,
): Promise<EditorialPost | null> {
  return fetchJson<EditorialPost | null>(
    `/media/posts/${encodeURIComponent(slug)}`,
    null,
    fetchFn,
  );
}

export async function getPublicPressAssets(
  fetchFn: typeof fetch = fetch,
): Promise<MediaAsset[]> {
  return fetchJson<MediaAsset[]>("/media/press-assets", [], fetchFn);
}

export async function getPublicJobs(
  fetchFn: typeof fetch = fetch,
): Promise<JobPosting[]> {
  return fetchJson<JobPosting[]>("/careers", [], fetchFn);
}

export async function submitJobApplication(
  jobId: string,
  payload: {
    full_name: string;
    email: string;
    phone?: string;
    linkedin_url?: string;
    portfolio_url?: string;
    cover_letter?: string;
  },
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(
      `${API_BASE}/api/v1/public/careers/${jobId}/apply`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { ok: false, error: err?.error?.message || "Submission failed" };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error. Please try again." };
  }
}

export async function submitContactInquiry(payload: {
  inquiry_type: string;
  full_name: string;
  email: string;
  company_name?: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/public/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { ok: false, error: err?.error?.message || "Submission failed" };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error. Please try again." };
  }
}
