import { getProject } from "@mulverse/content/projects";
import { error } from "@sveltejs/kit";
import { UNIVERSE_EXPLORER_REGISTRY } from "#lib/universe-explorer/registry/universe-registry";
import type { PageLoad } from "./$types";

export const load: PageLoad = ({ params }) => {
  const project = getProject(params.id);
  const universe = UNIVERSE_EXPLORER_REGISTRY.find((u) => u.id === params.id);

  if (!project || !universe) {
    error(404, `Project universe "${params.id}" not found`);
  }

  return {
    project,
    universe,
  };
};
