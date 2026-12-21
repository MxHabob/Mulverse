import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const waterUniverse: Universe = {
  id: "universe-08",
  slug: "water-universe",
  title: "Water Universe",
  description:
    "A fluid, shifting reality carved from endless waves and motion.",
  source: "travel-sequence",
  resources: {
    image: createPreviewDataUri("#12355b", "#2ec4b6"),
    width: 1200,
    height: 700,
    palette: { background: "#12355b", accent: "#2ec4b6" },
  },
};

export default waterUniverse;
