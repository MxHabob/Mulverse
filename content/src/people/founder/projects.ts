import { products } from "../../products";
import type { Project } from "./types";

const projects: Project[] = products.map((product) => ({
  slug: product.id,
  title: `${product.title} — ${product.category}`,
  client: product.company,
  year: "",
  category: product.category,
  summary: product.summary,
  image: product.image,
  url: product.liveLink ?? "",
}));

export default projects;
