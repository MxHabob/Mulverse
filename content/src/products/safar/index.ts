import type { ProductContent } from "../types";
import { productMedia } from "../media";

const safar: ProductContent = {
  id: "safar",
  title: "Safar",
  category: "AI / Travel",
  summary:
    "An AI travel planner that turns trip ideas into custom itineraries.",
  company: "Mulverse",
  image: "/portfolio/project4/project4.webp",
  primary: "#263745",
  secondary: "#e0dffc",
  platforms: ["Web", "Desktop", "Mobile"],
  liveLink: "https://safar-sable.vercel.app",
  description: [
    "A good trip is more than a list of places. Safar uses AI to shape travel ideas into custom itineraries.",
    "From the first spark of inspiration to a plan ready to explore, Safar helps bring the journey into focus.",
  ],
  media: productMedia("project4", 11),
};

export default safar;
