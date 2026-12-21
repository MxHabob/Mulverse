import type { ProductContent } from "../types";
import { productMedia } from "../media";

const painfx: ProductContent = {
  id: "painfx",
  title: "PainFX",
  category: "Healthcare / Communication",
  summary:
    "A web and mobile healthcare platform for messaging and real-time voice and video communication.",
  company: "Mulverse",
  image: "/portfolio/project5/project5.webp",
  primary: "#171717",
  secondary: "#ffd54f",
  platforms: ["Web", "Desktop", "Mobile"],
  description: [
    "Healthcare relies on clear communication. PainFX brings messaging, voice, and video together for real-time conversations.",
    "Its web and mobile experience gives care teams a shared place to connect.",
  ],
  media: productMedia("project5", 10),
};

export default painfx;
