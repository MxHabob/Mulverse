import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const defenderStrangesUniverse: Universe = {
  id: "universe-03",
  slug: "defender-stranges-universe",
  title: "Defender Strange's Universe",
  description: "The collapsing reality where America Chavez is first seen.",
  source: "depicted",
  resources: {
    image: createPreviewDataUri("#230f32", "#ef476f"),
    width: 1200,
    height: 700,
    palette: { background: "#230f32", accent: "#ef476f" },
  },
};

export default defenderStrangesUniverse;
