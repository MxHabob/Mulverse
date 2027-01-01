import { getPublicProductDownloads } from "#lib/api/platform.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ parent, fetch }) => {
  const { project } = await parent();
  const downloads = await getPublicProductDownloads(
    project.id.toUpperCase(),
    fetch,
  );
  return { downloads };
};
