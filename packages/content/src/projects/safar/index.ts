import type { ProjectContent } from "../types";
import { safarLegal } from "./legal";

const safar: ProjectContent = {
  id: "safar",
  title: "Safar",
  logo: "/projects/safar/logo.svg",
  category: "AI / Travel & Discovery",
  tags: ["AI", "Travel", "Mobile"],
  tagline: "Your digital passport to intentional travel.",
  summary:
    "An AI travel companion that turns inspiration into structured itineraries, curated stays, and live map discovery.",
  story:
    "Planning a trip often means drowning in open tabs. Mulverse created Safar to bring traveler identity, local experiences, and interactive mapping into one calm, intelligent journey planner.",
  vision:
    "To make every journey feel personally crafted—connecting travelers with places, stories, and routes tailored to how they actually explore.",
  company: "Mulverse",
  image: "/projects/safar/passport.png",
  primary: "#263745",
  secondary: "#e0dffc",
  platforms: ["Web", "Desktop", "Mobile"],
  legal: safarLegal,
  liveLink: "https://safar-sable.vercel.app",
  description: [
    "Safar blends a verified digital traveler passport with AI itinerary design, curated city guides, and interactive geographic discovery.",
    "Whether browsing stays on desktop or exploring nearby destinations on mobile, Safar keeps the entire journey in one place.",
  ],
  features: [
    {
      title: "Digital Traveler Passport",
      description:
        "A unified traveler identity that anchors preferences, verified status, and upcoming journeys.",
    },
    {
      title: "Curated City Experiences",
      description:
        "Surfaces stays, activities, and local stories organized by destination and travel style.",
    },
    {
      title: "Interactive Map Discovery",
      description:
        "Explores regional destinations visually on mobile and web with instant access to local listings.",
    },
  ],
  media: [
    {
      src: "/projects/safar/passport.png",
      type: "image",
      frame: "wide",
      alt: "Safar digital traveler passport interface",
      aspectRatio: 1355 / 603,
    },
    {
      src: "/projects/safar/explore.png",
      type: "image",
      frame: "standard",
      alt: "Safar destination experiences and stays grid",
      aspectRatio: 1280 / 581,
    },
    {
      src: "/projects/safar/map-mobile.png",
      type: "image",
      frame: "compact",
      alt: "Safar mobile interactive map discovery",
      aspectRatio: 597 / 1280,
    },
    {
      src: "/projects/safar/mobile-01.png",
      type: "image",
      frame: "compact",
      alt: "Safar mobile travel experience view",
      aspectRatio: 597 / 1280,
    },
    {
      src: "/projects/safar/mobile-02.png",
      type: "image",
      frame: "compact",
      alt: "Safar mobile journey planning screen",
      aspectRatio: 597 / 1280,
    },
    {
      src: "/projects/safar/mobile-03.png",
      type: "image",
      frame: "compact",
      alt: "Safar mobile destination details screen",
      aspectRatio: 597 / 1280,
    },
  ],
};

export default safar;
