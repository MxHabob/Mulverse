import type { ProductContent } from "../types";

const orbis: ProductContent = {
  id: "orbis",
  title: "Orbis",
  category: "Education / School Management",
  summary:
    "An on-premise educational management ecosystem for schools, universities, and multi-campus institutions.",
  company: "Mulverse",
  image: "/portfolio/orbis/ecosystem.png",
  primary: "#2a0a5e",
  secondary: "#f3e8f8",
  platforms: ["Web", "Desktop", "Mobile"],
  description: [
    "Orbis brings academic operations, examinations, attendance, timetabling, and financial management into one educational system.",
    "Designed for local-first and on-premise use, Orbis supports institutions operating one or many campuses across web, desktop, and mobile.",
  ],
  media: [
    {
      src: "/portfolio/orbis/ecosystem.png",
      type: "image",
      size: "big",
      alt: "Orbis educational ecosystem artwork",
      aspectRatio: 20 / 9,
    },
  ],
};

export default orbis;
