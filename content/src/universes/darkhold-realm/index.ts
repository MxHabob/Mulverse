import type { Universe } from "../types";
import { createPreviewDataUri } from "../preview";

export const darkholdRealm: Universe = {
  id: "universe-17",
  slug: "darkhold-realm",
  title: "Darkhold Realm",
  description: "The cursed magical domain connected to the Darkhold.",
  source: "referenced",
  resources: {
    image: createPreviewDataUri("#100b16", "#e63946"),
    width: 1200,
    height: 700,
    palette: { background: "#100b16", accent: "#e63946" },
  },
};

export default darkholdRealm;
