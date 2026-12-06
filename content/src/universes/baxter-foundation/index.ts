import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const baxterFoundation: Universe = {
  id: "universe-12",
  slug: "baxter-foundation",
  title: "Baxter Foundation",
  description: "The Earth-838 facility used to study multiversal incursions.",
  source: "depicted",
  resources: {
    image: createPreviewDataUri("#102a43", "#5bc0be"),
    width: 1200,
    height: 700,
    palette: { background: "#102a43", accent: "#5bc0be" },
  },
};

export default baxterFoundation;
