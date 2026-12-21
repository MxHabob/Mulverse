import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const bookOfVishantiRealm: Universe = {
  id: "universe-18",
  slug: "book-of-vishanti-realm",
  title: "Book of Vishanti Realm",
  description: "The sanctuary containing the counterforce to the Darkhold.",
  source: "depicted",
  resources: {
    image: createPreviewDataUri("#eaf4f4", "#2a9d8f"),
    width: 1200,
    height: 700,
    palette: { background: "#eaf4f4", accent: "#2a9d8f" },
  },
};

export default bookOfVishantiRealm;
