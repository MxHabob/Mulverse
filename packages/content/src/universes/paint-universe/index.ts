import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const paintUniverse: Universe = {
  id: "universe-05",
  slug: "paint-universe",
  title: "Paint Universe",
  description: "A vivid reality that behaves like living paint.",
  source: "travel-sequence",
  resources: {
    image: createPreviewDataUri("#f5c542", "#e94f64"),
    width: 1200,
    height: 700,
    palette: { background: "#f5c542", accent: "#e94f64" },
  },
};

export default paintUniverse;
