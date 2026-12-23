import type { Universe } from "../types";

export const dinosaurUniverse: Universe = {
  id: "universe-10",
  slug: "dinosaur-universe",
  title: "Dinosaur Universe",
  description: "A prehistoric reality glimpsed between dimensions.",
  source: "travel-sequence",
  resources: {
    image: "/universes/dinosaur-universe.jpg",
    width: 900,
    height: 600,
    palette: { background: "#4a306d", accent: "#f77f00" },
  },
};

export default dinosaurUniverse;
