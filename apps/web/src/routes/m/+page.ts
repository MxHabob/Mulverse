import {
  getPublicCategories,
  getPublicPostsPaginated,
} from "#lib/api/platform.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch }) => {
  const [categories, firstPage] = await Promise.all([
    getPublicCategories(fetch),
    getPublicPostsPaginated({ page: 1, per_page: 12, sort: "newest" }, fetch),
  ]);

  return {
    categories,
    firstPage,
  };
};
