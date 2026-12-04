import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const wundagore: Universe = {
  id: "universe-16",
  slug: "wundagore",
  title: "Mount Wundagore",
  description: "The ancient throne of the Darkhold on Earth-616.",
  source: "depicted",
  resources: {
    image: createPreviewDataUri("#351431", "#f4d35e"),
    width: 1200,
    height: 700,
    palette: { background: "#351431", accent: "#f4d35e" },
  },
};

export default wundagore;
