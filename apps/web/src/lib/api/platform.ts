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
  | { id: string; type: "divider" };

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "https://api.mulverse.com"
).replace(/\/+$/, "");

const CACHE_TTL_MS = 60_000;
const responseCache = new Map<string, { expiresAt: number; data: unknown }>();

async function fetchJson<T>(path: string, emptyValue: T): Promise<T> {
  const now = Date.now();
  const cached = responseCache.get(path);
  if (cached && cached.expiresAt > now) {
    return cached.data as T;
  }

  try {
    const res = await fetch(`${API_BASE}/api/v1/public${path}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return emptyValue;
    const data = (await res.json()) as T;
    responseCache.set(path, { expiresAt: now + CACHE_TTL_MS, data });
    return data;
  } catch {
    return emptyValue;
  }
}

export async function getPublicCategories(): Promise<MediaCategory[]> {
  return fetchJson<MediaCategory[]>("/media/categories", []);
}

export async function getPublicTags(): Promise<MediaTag[]> {
  return fetchJson<MediaTag[]>("/media/tags", []);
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

export async function getPublicPostsPaginated(params?: {
  category?: string;
  post_type?: string;
  tag?: string;
  search?: string;
  sort?: "newest" | "oldest";
  page?: number;
  per_page?: number;
}): Promise<PaginatedEditorialPostsResponse> {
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
  );
}

export type { EditorialPostSummary, PaginatedEditorialPostsResponse };

export async function getPublicPostBySlug(
  slug: string,
): Promise<EditorialPost | null> {
  try {
    const res = await fetch(
      `${API_BASE}/api/v1/public/media/posts/${encodeURIComponent(slug)}`,
      {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(4000),
      },
    );
    if (res.ok) return (await res.json()) as EditorialPost;
  } catch {
    // Network unavailable
  }
  return null;
}

export async function getPublicPressAssets(): Promise<MediaAsset[]> {
  return fetchJson<MediaAsset[]>("/media/press-assets", []);
}

export async function getPublicJobs(): Promise<JobPosting[]> {
  return fetchJson<JobPosting[]>("/careers", []);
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
