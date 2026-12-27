import type { ProjectContent } from "../types";
import { mliventLegal } from "./legal";

const mlivent: ProjectContent = {
  id: "mlivent",
  title: "Mlivent",
  logo: "/projects/mlivent/logo.svg",
  category: "AI / Financial Collaboration",
  tags: ["AI", "FinTech", "Product"],
  tagline: "AI-powered marketplace for specialized financial collaboration.",
  summary:
    "An independent, AI-powered financial marketplace connecting top financial professionals with companies seeking specialized financial services.",
  story:
    "Companies seeking specialized financial expertise often struggle with fragmented freelance tools and manual workflows. Mulverse engineered Mlivent across web, desktop, and backend to create an intelligent ecosystem for remote financial collaboration.",
  vision:
    "To make remote financial collaboration seamless and intelligent—simplifying project management, transaction tracking, and communication with AI.",
  company: "Mulverse",
  image: "/projects/mlivent/overview.png",
  primary: "#121214",
  secondary: "#eceef2",
  platforms: ["Web", "Desktop"],
  legal: mliventLegal,
  links: [],
  description: [
    "Mlivent unites financial analytics, profit-and-loss tracking, transaction intelligence, and AI-assisted project collaboration inside one cohesive workspace.",
    "Available across web and Tauri desktop, it empowers companies and financial specialists to collaborate remotely with full clarity.",
  ],
  features: [
    {
      title: "Financial Analytics & P/L",
      description:
        "Real-time profit-and-loss visualization, period comparisons, and structured cashflow insights.",
    },
    {
      title: "AI-Assisted Collaboration",
      description:
        "Streamlines communication, receipt processing, and remote financial project workflows.",
    },
    {
      title: "Web & Desktop Suite",
      description:
        "Delivers a unified workspace across Next.js web dashboards and a native Tauri desktop client.",
    },
  ],
  media: [
    {
      src: "/projects/mlivent/overview.png",
      type: "image",
      frame: "wide",
      alt: "Mlivent Profit and Loss analytics overview",
      aspectRatio: 1458 / 753,
    },
    {
      src: "/projects/mlivent/transactions.png",
      type: "image",
      frame: "standard",
      alt: "Mlivent financial transactions and ledger workspace",
      aspectRatio: 1458 / 741,
    },
  ],
};

export default mlivent;
