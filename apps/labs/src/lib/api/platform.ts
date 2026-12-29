import type {
  EditorialPostSummary,
  PaginatedEditorialPostsResponse,
} from "@mulverse/sdk";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "https://api.mulverse.com"
).replace(/\/+$/, "");

const CACHE_TTL_MS = 60_000;
const cache = new Map<string, { expiresAt: number; data: unknown }>();
const inFlight = new Map<string, Promise<unknown>>();

export async function getLabResearchPosts(
  fetchFn: typeof fetch = fetch,
): Promise<EditorialPostSummary[]> {
  const key = "/media/posts/paginated?post_type=research&per_page=24";
  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.data as EditorialPostSummary[];
  }

  const pending = inFlight.get(key);
  if (pending) {
    return (await pending) as EditorialPostSummary[];
  }

  const promise = (async () => {
    try {
      const res = await fetchFn(`${API_BASE}/api/v1/public${key}`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return [];
      const payload = (await res.json()) as PaginatedEditorialPostsResponse;
      const items = payload.items ?? [];
      cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data: items });
      return items;
    } catch {
      return [];
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, promise);
  return promise;
}
