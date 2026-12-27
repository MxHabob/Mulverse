import type { ProjectContent } from "../types";
import { orbisLegal } from "./legal";

const orbis: ProjectContent = {
  id: "orbis",
  title: "Orbis",
  logo: "/projects/orbis/logo.svg",
  category: "Education / Institutional Ecosystem",
  tags: ["Product", "AI", "Ecosystem"],
  tagline:
    "The next generation of high-performance learning systems — Education as it should be.",
  summary:
    "A next-generation, high-performance learning and educational management ecosystem built for data sovereignty, interactive learning, and schools, universities, institutes, and research centers.",
  story:
    "Orbis was born as the next generation of high-performance learning systems—giving schools, universities, institutes, and research centers full sovereignty over their data while uniting interactive learning and operations.",
  vision:
    "Education as it should be—a unified ecosystem connecting schools, universities, institutes, research centers, teachers, students, and parents with clarity and speed.",
  company: "Mulverse",
  image: "/projects/orbis/desktop-home.png",
  primary: "#2a0a5e",
  secondary: "#f3e8f8",
  platforms: ["Web", "Desktop", "Mobile"],
  legal: orbisLegal,
  description: [
    "Orbis brings together interactive learning (Orbis Learning), live voice and video classrooms, and AI curriculum linking with Ask Orbis.",
    "Extends across double-entry finance, payment gateways, smart attendance and camera monitoring, and DocForge—Mulverse's proprietary document engine built specifically for its systems.",
  ],
  features: [
    {
      title: "Orbis Learning & Live Voice/Video",
      description:
        "Virtual classrooms and real-time voice and video sessions paired with AI curriculum knowledge bases.",
    },
    {
      title: "Academics, Exams & Scheduling",
      description:
        "Conflict-aware timetabling, grading, and exam control with seating and protected secret numbers.",
    },
    {
      title: "Finance, Attendance & DocForge",
      description:
        "Multi-currency accounting, biometric/RFID/camera attendance, and DocForge—built by Mulverse for certificates and official documents.",
    },
    {
      title: "AI-Ready Research Infrastructure",
      description:
        "Engineered for research centers—preserving datasets, sources, and findings to power millions of AI agents toward breakthrough discovery and invention.",
    },
  ],
  media: [
    {
      src: "/projects/orbis/desktop-home.png",
      type: "image",
      frame: "wide",
      alt: "Orbis ERP home dashboard and institutional overview",
      aspectRatio: 1920 / 1040,
    },
    {
      src: "/projects/orbis/desktop-academics.png",
      type: "image",
      frame: "wide",
      alt: "Orbis academic performance and grade tracking",
      aspectRatio: 1920 / 1040,
    },
    {
      src: "/projects/orbis/desktop-schedule.png",
      type: "image",
      frame: "wide",
      alt: "Orbis conflict-aware timetabling and schedule grid",
      aspectRatio: 1920 / 1040,
    },
    {
      src: "/projects/orbis/desktop-finance.png",
      type: "image",
      frame: "wide",
      alt: "Orbis institutional finance and fee collection dashboard",
      aspectRatio: 1920 / 1040,
    },
    {
      src: "/projects/orbis/desktop-05.png",
      type: "image",
      frame: "standard",
      alt: "Orbis institutional operations workspace",
      aspectRatio: 1920 / 1040,
    },
    {
      src: "/projects/orbis/desktop-06.png",
      type: "image",
      frame: "standard",
      alt: "Orbis campus management module",
      aspectRatio: 1920 / 1040,
    },
    {
      src: "/projects/orbis/desktop-07.png",
      type: "image",
      frame: "standard",
      alt: "Orbis reporting and records view",
      aspectRatio: 1920 / 1040,
    },
    {
      src: "/projects/orbis/desktop-08.png",
      type: "image",
      frame: "standard",
      alt: "Orbis administrative controls view",
      aspectRatio: 1920 / 1040,
    },
    {
      src: "/projects/orbis/desktop-curriculum-ai.png",
      type: "image",
      frame: "standard",
      alt: "Orbis AI curriculum linking and knowledge base",
      aspectRatio: 1920 / 1040,
    },
    {
      src: "/projects/orbis/desktop-integrations-ai.png",
      type: "image",
      frame: "wide",
      alt: "Orbis AI providers and payment gateway integrations",
      aspectRatio: 1920 / 1040,
    },
    {
      src: "/projects/orbis/desktop-integrations-live.png",
      type: "image",
      frame: "wide",
      alt: "Orbis live classrooms, security cameras, and biometric integrations",
      aspectRatio: 1920 / 1040,
    },
    {
      src: "/projects/orbis/mobile-01.png",
      type: "image",
      frame: "compact",
      alt: "Orbis mobile student grades and financial statement",
      aspectRatio: 597 / 1280,
    },
    {
      src: "/projects/orbis/mobile-02.png",
      type: "image",
      frame: "compact",
      alt: "Orbis mobile academic companion screen",
      aspectRatio: 597 / 1280,
    },
    {
      src: "/projects/orbis/mobile-03.png",
      type: "image",
      frame: "compact",
      alt: "Orbis mobile institutional portal screen",
      aspectRatio: 597 / 1280,
    },
  ],
};

export default orbis;
