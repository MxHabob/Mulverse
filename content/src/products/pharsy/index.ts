import type { ProductContent } from "../types";
import { productMedia } from "../media";

const pharsy: ProductContent = {
  id: "pharsy",
  title: "Pharsy",
  category: "ERP / Accounting",
  summary:
    "An ERP platform for inventory, sales, finance, reporting, multi-branch operations, and role-based access.",
  company: "Mulverse",
  image: "/portfolio/project2/project2.webp",
  primary: "#0e0063",
  secondary: "#e1e1f9",
  platforms: ["Web", "Desktop", "Mobile"],
  description: [
    "Operations should move as one. Pharsy brings inventory, sales, finance, and reporting into a connected business platform.",
    "Multi-branch workflows and role-based access help teams keep their day-to-day work organized.",
  ],
  media: productMedia("project2", 3, "video"),
};

export default pharsy;
