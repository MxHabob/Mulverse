import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const flowerUniverse: Universe = {
  id: "universe-07",
  slug: "flower-universe",
  title: "Flower Universe",
  description:
    "A botanical dimension where every bloom feels alive and watchful.",
  source: "travel-sequence",
  resources: {
    image: createPreviewDataUri("#203a2b", "#ff7b9c"),
    width: 1200,
    height: 700,
    palette: { background: "#203a2b", accent: "#ff7b9c" },
  },
};

export default flowerUniverse;
