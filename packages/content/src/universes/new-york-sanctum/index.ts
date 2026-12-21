import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const newYorkSanctum: Universe = {
  id: "universe-13",
  slug: "new-york-sanctum",
  title: "New York Sanctum",
  description: "The Earth-616 Sanctum Sanctorum and its protected city.",
  source: "depicted",
  resources: {
    image: createPreviewDataUri("#263238", "#b56576"),
    width: 1200,
    height: 700,
    palette: { background: "#263238", accent: "#b56576" },
  },
};

export default newYorkSanctum;
