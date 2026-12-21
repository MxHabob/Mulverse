import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const cubeUniverse: Universe = {
  id: "universe-07",
  slug: "cube-universe",
  title: "Cube Universe",
  description: "A geometric reality of shifting solid forms.",
  source: "travel-sequence",
  resources: {
    image: createPreviewDataUri("#1d3557", "#e63946"),
    width: 1200,
    height: 700,
    palette: { background: "#1d3557", accent: "#e63946" },
  },
};

export default cubeUniverse;
