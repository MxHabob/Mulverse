import type { ProjectContent } from "../types";
import { painfxLegal } from "./legal";

const painfx: ProjectContent = {
  id: "painfx",
  title: "PainFX",
  logo: "/projects/painfx/logo.svg",
  category: "Healthcare / Real-Time Care",
  tags: ["Product", "Healthcare", "Mobile"],
  tagline: "Clinical communication at the speed of care.",
  summary:
    "A dedicated healthcare communication platform uniting secure messaging with real-time voice and video consultations.",
  story:
    "In clinical environments, delayed or fragmented communication costs time that patients do not have. Mulverse built PainFX to give care teams a single, reliable channel for urgent coordination.",
  vision:
    "To remove communication friction across medical teams so clinicians can focus entirely on patient outcomes.",
  company: "Mulverse",
  image: "/projects/painfx/cover.svg",
  primary: "#171717",
  secondary: "#ffd54f",
  platforms: ["Web", "Desktop", "Mobile"],
  legal: painfxLegal,
  description: [
    "PainFX brings structured clinical messaging, instant voice calls, and low-latency video consultations together in one focused healthcare platform.",
    "Designed for care teams on the move, it keeps conversations synchronized across web, desktop, and mobile.",
  ],
  features: [
    {
      title: "Real-Time Voice & Video",
      description:
        "High-clarity audio and video rooms built for rapid clinical consultations and team huddles.",
    },
    {
      title: "Focused Care Messaging",
      description:
        "Keeps patient-care threads organized and accessible across desktop and mobile devices.",
    },
    {
      title: "Cross-Device Continuity",
      description:
        "Transitions smoothly between hospital workstations and mobile devices without losing context.",
    },
  ],
  media: [
    {
      src: "/projects/painfx/cover.svg",
      type: "image",
      frame: "wide",
      alt: "PainFX healthcare communication visual identity",
      aspectRatio: 4 / 3,
    },
    {
      src: "/projects/painfx/mobile-appointment.png",
      type: "image",
      frame: "compact",
      alt: "PainFX mobile health counseling appointment and care actions",
      aspectRatio: 606 / 1280,
    },
    {
      src: "/projects/painfx/mobile-reservations.png",
      type: "image",
      frame: "compact",
      alt: "PainFX mobile specialist reservations timeline",
      aspectRatio: 606 / 1280,
    },
    {
      src: "/projects/painfx/mobile-discounts.png",
      type: "image",
      frame: "compact",
      alt: "PainFX mobile clinic offers and cashback promo codes",
      aspectRatio: 606 / 1280,
    },
  ],
};

export default painfx;
