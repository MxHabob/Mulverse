import { error } from "@sveltejs/kit";
import {
  getPublicCategories,
  getPublicPostBySlug,
  getPublicPostsPaginated,
  getPublicTags,
} from "#lib/api/platform.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ params, fetch }) => {
  const [post, categories, tags, recent] = await Promise.all([
    getPublicPostBySlug(params.slug, fetch),
    getPublicCategories(fetch),
    getPublicTags(fetch),
    getPublicPostsPaginated({ page: 1, per_page: 4 }, fetch),
  ]);

  if (!post) {
    error(404, "Article not found");
  }

  const related = recent.items
    .filter((p) => p.slug !== params.slug)
    .slice(0, 3);

  return {
    post,
    categories,
    tags,
    related,
  };
};
