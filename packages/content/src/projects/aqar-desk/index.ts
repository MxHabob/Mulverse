import type { ProjectContent } from "../types";
import { aqarDeskLegal } from "./legal";

const aqarDesk: ProjectContent = {
  id: "aqar-desk",
  title: "AqarDesk",
  logo: "/projects/aqar-desk/logo.svg",
  category: "Real Estate / Property Operations",
  tags: ["Product", "Desktop", "CRM"],
  tagline: "One place to manage your properties.",
  summary:
    "A unified real-estate platform connecting public property discovery with office management for properties, units, tenants, owners, contracts, and payments.",
  story:
    "Instead of juggling disconnected listing portals and tracking sheets, AqarDesk unifies property discovery with complete day-to-day office operations.",
  vision:
    "To be the everyday workspace for modern real-estate agencies—from first viewing to signed contract.",
  company: "Mulverse",
  image: "/projects/aqar-desk/website.png",
  primary: "#171717",
  secondary: "#f4c400",
  platforms: ["Web", "Desktop", "Mobile"],
  legal: aqarDeskLegal,
  liveLink: "https://aqar-desk.vercel.app/",
  description: [
    "AqarDesk pairs a clean property discovery storefront with an internal command center for agencies, brokers, and property owners.",
    "Teams can publish verified listings, inspect detailed architectural specifications, manage media libraries, and enforce granular role-based permissions.",
  ],
  features: [
    {
      title: "Properties, Units & Contracts",
      description:
        "End-to-end lifecycle for listings, units, tenants, owners, contract templates, and payment tracking.",
    },
    {
      title: "Local & Shared Office Sync",
      description:
        "Operates reliably in offline-ready local setups as well as shared multi-user office environments.",
    },
    {
      title: "Media & Role Governance",
      description:
        "Centralized property media library, audit logs, and granular role-based access control for office teams.",
    },
  ],
  media: [
    {
      src: "/projects/aqar-desk/hero.png",
      type: "image",
      frame: "wide",
      alt: "AqarDesk property discovery homepage",
      aspectRatio: 1920 / 875,
    },
    {
      src: "/projects/aqar-desk/dashboard.png",
      type: "image",
      frame: "wide",
      alt: "AqarDesk agency operations dashboard",
      aspectRatio: 1280 / 595,
    },
    {
      src: "/projects/aqar-desk/roles.png",
      type: "image",
      frame: "standard",
      alt: "AqarDesk roles and permissions management",
      aspectRatio: 1920 / 892,
    },
    {
      src: "/projects/aqar-desk/media-library.png",
      type: "image",
      frame: "standard",
      alt: "AqarDesk property media library",
      aspectRatio: 1920 / 892,
    },
    {
      src: "/projects/aqar-desk/website.png",
      type: "image",
      frame: "standard",
      alt: "AqarDesk storefront presentation",
      aspectRatio: 4 / 3,
    },
  ],
};

export default aqarDesk;
