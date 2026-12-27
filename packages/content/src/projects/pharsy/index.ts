import type { ProjectContent } from "../types";
import { pharsyLegal } from "./legal";

const pharsy: ProjectContent = {
  id: "pharsy",
  title: "Pharsy",
  logo: "/projects/pharsy/logo.svg",
  category: "ERP / Enterprise Operations",
  tags: ["Product", "ERP", "Operations"],
  tagline: "Precision control across every branch and ledger.",
  summary:
    "A modular ERP platform unifying inventory, purchasing, sales, accounting, and multi-branch permissions in one responsive workspace.",
  story:
    "Growing businesses outgrow fragmented tools quickly. Mulverse designed Pharsy so warehouse teams, accountants, and branch managers work from a single source of truth with zero friction.",
  vision:
    "To give emerging and established enterprises an intuitive, AI-assisted ERP backbone that scales cleanly from one branch to many.",
  company: "Mulverse",
  image: "/projects/pharsy/inventory-dark.png",
  primary: "#0e0063",
  secondary: "#e1e1f9",
  platforms: ["Web", "Desktop", "Mobile"],
  legal: pharsyLegal,
  description: [
    "Operations should move as one. Pharsy connects inventory tracking, batch expiry, purchasing, sales, and financial reporting inside a high-speed enterprise workspace.",
    "Multi-branch workflows, barcode operations, and strict role-based permissions keep every department aligned in both light and dark modes.",
  ],
  features: [
    {
      title: "Live Inventory & Expiry Tracking",
      description:
        "Monitors stock levels, branch transfers, barcodes, and batch expiration dates in real time.",
    },
    {
      title: "Connected Accounting & Sales",
      description:
        "Links purchasing, sales, and financial ledgers automatically so reports stay accurate at every moment.",
    },
    {
      title: "Branch & Role Governance",
      description:
        "Separates branch contexts cleanly while enforcing granular permissions for every action.",
    },
  ],
  media: [
    {
      src: "/projects/pharsy/inventory-dark.png",
      type: "image",
      frame: "wide",
      alt: "Pharsy dark mode inventory workspace",
      aspectRatio: 1280 / 615,
    },
    {
      src: "/projects/pharsy/inventory-create.png",
      type: "image",
      frame: "standard",
      alt: "Pharsy new inventory items entry and permission guard",
      aspectRatio: 1280 / 615,
    },
    {
      src: "/projects/pharsy/items-list.png",
      type: "image",
      frame: "standard",
      alt: "Pharsy items catalog and branch availability table",
      aspectRatio: 1280 / 610,
    },
  ],
};

export default pharsy;
