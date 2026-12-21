import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const earth838: Universe = {
  id: "universe-02",
  slug: "earth-838",
  title: "Earth-838",
  description:
    "A more advanced reality shaped by ambition, suffering, and cosmic scale.",
  source: "depicted",
  resources: {
    image: createPreviewDataUri("#421d4f", "#e08c4b"),
    width: 1200,
    height: 700,
    palette: { background: "#421d4f", accent: "#e08c4b" },
  },
};

export default earth838;
