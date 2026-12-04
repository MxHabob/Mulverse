import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const kamarTaj: Universe = {
  id: "universe-14",
  slug: "kamar-taj",
  title: "Kamar-Taj",
  description:
    "The ancient sanctuary where knowledge and mystic discipline converge.",
  source: "depicted",
  resources: {
    image: createPreviewDataUri("#334e68", "#d9a441"),
    width: 1200,
    height: 700,
    palette: { background: "#334e68", accent: "#d9a441" },
  },
};

export default kamarTaj;
