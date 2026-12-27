import type { ProjectContent } from "../types";
import { cacBankLegal } from "./legal";

const cacBank: ProjectContent = {
  id: "cac-bank",
  title: "CAC Bank Annual Report",
  logo: "/projects/cac-bank/logo.svg",
  category: "FinTech / Interactive Annual Report",
  tags: ["Brand", "Interactive", "Web"],
  tagline: "Interactive digital annual report & banking performance portal.",
  summary:
    "An interactive digital annual report platform for CAC Bank—transforming financial statements, governance structure, and e-banking milestones into a live web experience.",
  story:
    "Traditional PDF annual reports make financial analysis static and hard to explore. Mulverse built an interactive Next.js annual report platform for CAC Bank with multi-year navigation, live financial charts, and CMS-managed report sections.",
  vision:
    "To set a modern standard for institutional transparency—turning annual financial reporting into an accessible, data-driven digital experience.",
  company: "Mulverse",
  image: "/projects/cac-bank/hero.png",
  primary: "#0f4c81",
  secondary: "#e8f1fa",
  platforms: ["Web", "Mobile"],
  legal: cacBankLegal,
  liveLink: "https://cac-bank.vercel.app",
  links: [{ href: "https://cac-bank.vercel.app", label: "LIVE REPORT" }],
  description: [
    "The CAC Bank Annual Report platform presents multi-year financial performance, organizational structure, management commentary, and digital banking services in an interactive web portal.",
    "Equipped with dynamic annual report charts and structured section publishing, stakeholders can inspect bank metrics effortlessly across devices.",
  ],
  features: [
    {
      title: "Interactive Financial Charts",
      description:
        "Visualizes multi-year banking performance, asset growth, and operational metrics dynamically.",
    },
    {
      title: "Structured Report Sections",
      description:
        "Organizes financial analysis, governance structure, management insights, and e-banking milestones cleanly.",
    },
    {
      title: "Multi-Year Publishing System",
      description:
        "Enables creating, editing, and publishing annual report editions with instant year switching.",
    },
  ],
  media: [
    {
      src: "/projects/cac-bank/hero.png",
      type: "image",
      frame: "wide",
      alt: "CAC Bank Annual Report interactive cover and 3D hero",
      aspectRatio: 1919 / 920,
    },
    {
      src: "/projects/cac-bank/e-banking.png",
      type: "image",
      frame: "wide",
      alt: "CAC Bank e-Banking digital services showcase",
      aspectRatio: 1080 / 687,
    },
    {
      src: "/projects/cac-bank/cacmobile.png",
      type: "image",
      frame: "standard",
      alt: "CAC Bank mobile banking services presentation",
      aspectRatio: 1080 / 686,
    },
    {
      src: "/projects/cac-bank/leadership.png",
      type: "image",
      frame: "wide",
      alt: "CAC Bank Board of Directors and executive leadership gallery",
      aspectRatio: 1280 / 571,
    },
    {
      src: "/projects/cac-bank/governance.png",
      type: "image",
      frame: "wide",
      alt: "CAC Bank executive management and governance structure",
      aspectRatio: 1280 / 576,
    },
    {
      src: "/projects/cac-bank/acknowledgment.png",
      type: "image",
      frame: "standard",
      alt: "CAC Bank external auditor acknowledgment and signatures",
      aspectRatio: 1280 / 578,
    },
    {
      src: "/projects/cac-bank/timeline.png",
      type: "image",
      frame: "standard",
      alt: "CAC Bank annual report production and audit timeline",
      aspectRatio: 1280 / 568,
    },
  ],
};

export default cacBank;
