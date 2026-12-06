import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const comicUniverse: Universe = {
  id: "universe-09",
  slug: "comic-universe",
  title: "Comic Universe",
  description: "A two-dimensional illustrated reality in the travel sequence.",
  source: "travel-sequence",
  resources: {
    image: createPreviewDataUri("#fff3b0", "#e63946"),
    width: 1200,
    height: 700,
    palette: { background: "#fff3b0", accent: "#e63946" },
  },
};

export default comicUniverse;
