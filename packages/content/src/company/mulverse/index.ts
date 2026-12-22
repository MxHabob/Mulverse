import { brandTokens } from "@mulverse/identity";
import type { CompanyContent } from "../types";

const mulverse: CompanyContent = {
  name: "Mulverse",
  category: "Technology company",
  tagline: brandTokens.identity.tagline,
  description:
    "Mulverse is a technology company with a bold, evolving vision: bring boundless solutions to the world and connect them in one universe.",
  vision:
    "A more connected future starts with ideas built to make a difference.",
  aboutTitle: ["Technology that", "moves worlds."],
  homeDescription:
    "Ideas can change the way the world works. Mulverse brings ambitious technology into focus, turning possibility into connected solutions.",
  aboutQuote: "We build technology for a world that never stands still.",
  aboutDescription:
    "Mulverse brings AI, software, and digital products together to solve practical problems—from how businesses operate to how people explore and connect.",
  footerInvitation: ["The next", "possibility", "starts here."],
  services: [
    {
      label: "Intelligence",
      title: "Technology that sees further",
      color: "#8a2be2",
      description:
        "We explore ways to make complex information more useful, from detecting manipulated media to shaping travel plans.",
      options: [
        {
          title: "Media analysis",
          description:
            "Authen applies deep learning to help identify manipulated media.",
        },
        {
          title: "AI trip planning",
          description: "Safar turns travel ideas into custom itineraries.",
        },
      ],
    },
    {
      label: "Operations",
      title: "Complexity, brought together",
      color: "#263745",
      description:
        "Connected workflows help teams keep essential information and activity in view.",
      options: [
        {
          title: "Business management",
          description:
            "Pharsy brings inventory, sales, finance, and reporting into one ERP.",
        },
        {
          title: "Multi-branch workflows",
          description:
            "Role-based access supports work across teams and branches.",
        },
      ],
    },
    {
      label: "Connection",
      title: "Closer, clearer communication",
      color: "#dc143c",
      description:
        "Digital products can make it easier for people and teams to stay connected.",
      options: [
        {
          title: "Real-time care communication",
          description:
            "PainFX brings healthcare messaging, voice, and video together.",
        },
        {
          title: "Web and mobile experiences",
          description: "Products are shaped around the way people use them.",
        },
      ],
    },
  ],
  process: [
    {
      label: "Direction",
      title: "Start with the right question",
      color: "#444444",
      description:
        "Every product begins with a clear view of the challenge and the people it affects.",
      options: [
        {
          title: "Understand the need",
          description: "Define the problem before deciding on the technology.",
        },
        {
          title: "Map the opportunity",
          description:
            "Find where a focused solution can make a meaningful difference.",
        },
        {
          title: "Set the direction",
          description: "Shape an idea into a product with a clear purpose.",
        },
      ],
    },
    {
      label: "Build",
      title: "Make possibility tangible",
      color: "#f2ffbd",
      description:
        "Ideas become useful when engineering, design, and iteration work together.",
      options: [
        {
          title: "Design the experience",
          description: "Make the product understandable and natural to use.",
        },
        {
          title: "Build the system",
          description: "Turn the concept into a dependable digital product.",
        },
        {
          title: "Learn and improve",
          description: "Use what the product reveals to guide what comes next.",
        },
      ],
    },
  ],
  contact: {
    generalEmail: "hello@mulverse.com",
    businessEmail: "business@mulverse.com",
    whatsapp: {
      number: "+967 776436430",
      url: "https://wa.me/967776436430",
    },
  },
  socialLinks: [
    { name: "Website", url: "https://www.mulverse.com" },
    { name: "Discord", url: "https://discord.gg/e64gRQZhP" },
    { name: "GitHub", url: "https://github.com/mulverseco" },
    { name: "X", url: "https://x.com/mulverseco" },
  ],
};

export default mulverse;
