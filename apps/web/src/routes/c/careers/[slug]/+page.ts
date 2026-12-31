import { error } from "@sveltejs/kit";
import { getPublicJobs } from "#lib/api/platform.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ params, fetch }) => {
  const jobs = await getPublicJobs(fetch);
  const job = jobs.find((j) => j.slug === params.slug) ?? null;

  if (!job) {
    error(404, "Position not found");
  }

  return { job };
};
