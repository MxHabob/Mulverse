import { getPublicPostsPaginated } from "#lib/api/platform.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch }) => {
  const res = await getPublicPostsPaginated(
    {
      page: 1,
      per_page: 24,
      post_type: "research",
    },
    fetch,
  );

  return {
    papers: res.items,
  };
};
