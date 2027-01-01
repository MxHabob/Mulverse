import type { ProjectContent } from "../types";
import { safeLegal } from "./legal";

const safe: ProjectContent = {
  id: "safe",
  title: "Mulverse Safe",
  logo: "/projects/safe/logo.svg",
  category: "Cybersecurity / Digital Defense",
  tags: ["Security", "Privacy", "SaaS"],
  tagline: "Unified security for people and organizations.",
  summary:
    "An integrated cybersecurity platform uniting personal digital protection, private credential management, and enterprise network and endpoint defense in one system.",
  story:
    "Modern digital life demands protection that works seamlessly across every device and network. Mulverse Safe was built to bring personal privacy and institutional security together in one unified platform.",
  vision:
    "A safer digital world where individuals and organizations stay protected everywhere—with complete clarity, privacy, and control.",
  company: "Mulverse",
  image: "/projects/safe/desktop-overview.png",
  primary: "#D32F2F",
  secondary: "#FDECEC",
  platforms: ["Web", "Desktop", "Mobile"],
  legalLinks: {
    terms: "/p/safe/terms",
    privacy: "/p/safe/privacy",
  },
  legal: safeLegal,
  description: [
    "Mulverse Safe brings personal digital safety and organizational defense together—protecting accounts, communications, devices, and networks from a single trusted platform.",
    "From everyday mobile privacy and credential security to continuous enterprise monitoring and rapid response, every layer works as one.",
  ],
  features: [
    {
      title: "Personal Privacy & Vault",
      description:
        "Protects sensitive credentials, private records, and trusted recovery in one encrypted space.",
    },
    {
      title: "Proactive Threat Prevention",
      description:
        "Detects and blocks suspicious links, messages, and digital fraud before they reach the user.",
    },
    {
      title: "Enterprise Defense & Governance",
      description:
        "Unifies device visibility, network monitoring, compliance checks, and incident response.",
    },
  ],
  media: [
    {
      src: "/projects/safe/desktop-overview.png",
      type: "image",
      frame: "wide",
      alt: "Mulverse Safe enterprise security overview dashboard showing threat activity and incident metrics",
      aspectRatio: 1911 / 1042,
    },
    {
      src: "/projects/safe/desktop-devices.png",
      type: "image",
      frame: "wide",
      alt: "Mulverse Safe monitored devices inventory with risk scores and operating system status",
      aspectRatio: 1911 / 1042,
    },
    {
      src: "/projects/safe/desktop-network-alerts.png",
      type: "image",
      frame: "wide",
      alt: "Mulverse Safe live network alerts and listener inspection table",
      aspectRatio: 1911 / 1042,
    },
    {
      src: "/projects/safe/desktop-compliance.png",
      type: "image",
      frame: "standard",
      alt: "Mulverse Safe compliance score and installed package publisher verification",
      aspectRatio: 1911 / 1042,
    },
    {
      src: "/projects/safe/desktop-agent-deployment.png",
      type: "image",
      frame: "standard",
      alt: "Mulverse Safe agent deployment center with integrated command workspace",
      aspectRatio: 1911 / 1042,
    },
    {
      src: "/projects/safe/desktop-signin.png",
      type: "image",
      frame: "standard",
      alt: "Mulverse Safe desktop workspace sign-in experience",
      aspectRatio: 1911 / 1042,
    },
    {
      src: "/projects/safe/mobile-message-scanner.png",
      type: "image",
      frame: "compact",
      alt: "Mulverse Safe mobile scanner for suspicious messages, links, and QR codes",
      aspectRatio: 373 / 800,
    },
    {
      src: "/projects/safe/mobile-local-shield.png",
      type: "image",
      frame: "compact",
      alt: "Mulverse Safe mobile local protection shield and live threat blocking",
      aspectRatio: 597 / 1280,
    },
    {
      src: "/projects/safe/mobile-pass-vault.png",
      type: "image",
      frame: "compact",
      alt: "Mulverse Pass encrypted vault for logins, 2FA codes, and secret notes",
      aspectRatio: 597 / 1280,
    },
    {
      src: "/projects/safe/mobile-protection-center.png",
      type: "image",
      frame: "compact",
      alt: "Mulverse Safe mobile protection center for scam calls, notifications, and app audits",
      aspectRatio: 597 / 1280,
    },
    {
      src: "/projects/safe/mobile-workspace.png",
      type: "image",
      frame: "compact",
      alt: "Mulverse Safe mobile account and active protection modules overview",
      aspectRatio: 597 / 1280,
    },
  ],
};

export default safe;
