import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const illuminatiHeadquarters: Universe = {
  id: "universe-11",
  slug: "illuminati-headquarters",
  title: "Illuminati Headquarters",
  description:
    "The secret command center of the universe’s most powerful defenders.",
  source: "depicted",
  resources: {
    image: createPreviewDataUri("#25283d", "#9bd1d4"),
    width: 1200,
    height: 700,
    palette: { background: "#25283d", accent: "#9bd1d4" },
  },
};

export default illuminatiHeadquarters;
