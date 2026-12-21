import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const sinisterStrangesUniverse: Universe = {
  id: "universe-04",
  slug: "sinister-stranges-universe",
  title: "Sinister Strange's Universe",
  description: "A dead, snow-covered reality marked by an incursion.",
  source: "depicted",
  resources: {
    image: createPreviewDataUri("#17212b", "#d14e61"),
    width: 1200,
    height: 700,
    palette: { background: "#17212b", accent: "#d14e61" },
  },
};

export default sinisterStrangesUniverse;
