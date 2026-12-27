import type { ProjectContent } from "../types";
import { malakBoxLegal } from "./legal";

const malakBox: ProjectContent = {
  id: "malak-box",
  title: "Malak Box",
  logo: "/projects/malak-box/logo.svg",
  category: "E-Commerce / Curated Gifting",
  tags: ["Brand", "Commerce", "Web"],
  tagline: "Thoughtful gift boxes, curated and delivered effortlessly.",
  summary:
    "A curated gift-box e-commerce platform built with Next.js, blending boutique brand storytelling with seamless collection discovery.",
  story:
    "Gifting should feel personal rather than transactional. Mulverse crafted Malak Box as a modern digital storefront where curated collections, seasonal gift sets, and bespoke packaging come together in one warm shopping experience.",
  vision:
    "To turn everyday moments into memorable unboxing experiences through an intuitive, high-converting digital boutique.",
  company: "Mulverse",
  image: "/projects/malak-box/desktop-featured.png",
  primary: "#9b5663",
  secondary: "#f9ecef",
  platforms: ["Web", "Mobile"],
  legal: malakBoxLegal,
  liveLink: "https://malak-box.vercel.app",
  description: [
    "Malak Box delivers an editorial e-commerce storefront designed around curated gift collections, featured boxes, and smooth mobile browsing.",
    "Built with a fast Next.js architecture, it connects rich visual merchandising with frictionless order discovery.",
  ],
  features: [
    {
      title: "Curated Gift Collections",
      description:
        "Organizes seasonal and bespoke gift boxes into clean, browsable collections.",
    },
    {
      title: "Boutique Visual Identity",
      description:
        "Pairs soft rose-toned branding with high-resolution product presentation across desktop and mobile.",
    },
    {
      title: "Fast Next.js Storefront",
      description:
        "Delivers instant page transitions, responsive drawers, and smooth product discovery.",
    },
  ],
  media: [
    {
      src: "/projects/malak-box/desktop-featured.png",
      type: "image",
      frame: "wide",
      alt: "Malak Box desktop featured showcase and latest drop",
      aspectRatio: 1349 / 636,
    },
    {
      src: "/projects/malak-box/desktop-shop.png",
      type: "image",
      frame: "wide",
      alt: "Malak Box desktop catalog with category filters",
      aspectRatio: 1351 / 615,
    },
    {
      src: "/projects/malak-box/cover.png",
      type: "image",
      frame: "wide",
      alt: "Malak Box curated gift boutique brand identity",
      aspectRatio: 1212 / 822,
    },
    {
      src: "/projects/malak-box/mobile-catalog.png",
      type: "image",
      frame: "compact",
      alt: "Malak Box mobile catalog and featured gift sets",
      aspectRatio: 597 / 1280,
    },
    {
      src: "/projects/malak-box/mobile-box.png",
      type: "image",
      frame: "compact",
      alt: "Malak Box curated gift box details and cart action",
      aspectRatio: 597 / 1280,
    },
    {
      src: "/projects/malak-box/mobile-menu.png",
      type: "image",
      frame: "compact",
      alt: "Malak Box mobile store categories navigation",
      aspectRatio: 597 / 1280,
    },
  ],
};

export default malakBox;
