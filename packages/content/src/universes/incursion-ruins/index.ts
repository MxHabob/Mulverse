import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const incursionRuins: Universe = {
  id: "universe-20",
  slug: "incursion-ruins",
  title: "Incursion Ruins",
  description: "A reality erased when two universes collide.",
  source: "referenced",
  resources: {
    image: createPreviewDataUri("#1c1c28", "#e63946"),
    width: 1200,
    height: 700,
    palette: { background: "#1c1c28", accent: "#e63946" },
  },
};

export default incursionRuins;
