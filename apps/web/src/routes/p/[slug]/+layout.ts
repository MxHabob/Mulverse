import { error } from "@sveltejs/kit";
import { getProject } from "@mulverse/content/projects";
import type { LayoutLoad } from "./$types";

export const load: LayoutLoad = ({ params }) => {
  const project = getProject(params.slug);

  if (!project) {
    error(404, "Product not found");
  }

  return { project };
};
