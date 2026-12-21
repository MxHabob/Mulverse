import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const americaChavezHome: Universe = {
  id: "universe-19",
  slug: "america-chavez-home",
  title: "America Chavez's Home Universe",
  description: "The unknown reality America remembers as home.",
  source: "referenced",
  resources: {
    image: createPreviewDataUri("#1b4965", "#f9c74f"),
    width: 1200,
    height: 700,
    palette: { background: "#1b4965", accent: "#f9c74f" },
  },
};

export default americaChavezHome;
