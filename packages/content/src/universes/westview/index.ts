import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const westview: Universe = {
  id: "universe-15",
  slug: "westview",
  title: "Westview",
  description: "The town where Wanda Maximoff lives before the siege.",
  source: "referenced",
  resources: {
    image: createPreviewDataUri("#f28482", "#355070"),
    width: 1200,
    height: 700,
    palette: { background: "#f28482", accent: "#355070" },
  },
};

export default westview;
