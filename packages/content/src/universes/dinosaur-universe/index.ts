import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const dinosaurUniverse: Universe = {
  id: "universe-10",
  slug: "dinosaur-universe",
  title: "Dinosaur Universe",
  description: "A prehistoric reality glimpsed between dimensions.",
  source: "travel-sequence",
  resources: {
    image: createPreviewDataUri("#4a306d", "#f77f00"),
    width: 1200,
    height: 700,
    palette: { background: "#4a306d", accent: "#f77f00" },
  },
};

export default dinosaurUniverse;
