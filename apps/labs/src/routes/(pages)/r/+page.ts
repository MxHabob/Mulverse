import { getLabResearchPosts } from "#lib/api/platform.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch }) => {
  const papers = await getLabResearchPosts(fetch);
  return { papers };
};
