import { getPublicJobs } from "#lib/api/platform.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch }) => {
  const jobs = await getPublicJobs(fetch);
  return { jobs };
};
