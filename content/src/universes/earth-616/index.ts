import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const earth616: Universe = {
  id: "universe-01",
  slug: "earth-616",
  title: "Earth-616",
  description: "The primary reality and home of Doctor Strange.",
  source: "depicted",
  resources: {
    image: createPreviewDataUri("#102a43", "#39b5a4"),
    width: 1200,
    height: 700,
    palette: { background: "#102a43", accent: "#39b5a4" },
  },
};

export default earth616;
