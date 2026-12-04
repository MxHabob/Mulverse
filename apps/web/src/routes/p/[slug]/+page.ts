import { error } from "@sveltejs/kit";
import { getProduct } from "@mulverse/content/products";
import type { PageLoad } from "./$types";

export const load: PageLoad = ({ params }) => {
  const project = getProduct(params.slug);

  if (!project) {
    error(404, "Product not found");
  }

  return { project };
};
