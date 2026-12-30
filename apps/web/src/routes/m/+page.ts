import {
  getPublicCategories,
  getPublicPostsPaginated,
} from "#lib/api/platform.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch, url }) => {
  const category = url.searchParams.get("category")?.trim() || "";
  const q = url.searchParams.get("q")?.trim() || "";
  const sort =
    url.searchParams.get("sort") === "oldest"
      ? ("oldest" as const)
      : ("newest" as const);
  const rawPage = Number(url.searchParams.get("page") || "1");
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const [categories, firstPage] = await Promise.all([
    getPublicCategories(fetch),
    getPublicPostsPaginated(
      {
        page,
        per_page: 12,
        category: category || undefined,
        search: q || undefined,
        sort,
      },
      fetch,
    ),
  ]);

  return {
    categories,
    firstPage,
    initialFilters: { category, q, sort },
  };
};
