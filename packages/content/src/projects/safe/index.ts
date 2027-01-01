import type { ProjectContent } from "../types";
import { safeLegal } from "./legal";

const safe: ProjectContent = {
  id: "safe",
  title: "Mulverse Safe",
  logo: "/projects/safe/logo.svg",
  category: "Cybersecurity / Digital Protection",
  tags: ["Security", "Privacy", "SaaS"],
  tagline: "Quiet, complete protection for people and organizations.",
  summary:
    "A unified cybersecurity platform combining personal protection—message, link, and QR scanning, an encrypted password vault, and digital legacy—with enterprise device, network, and compliance defense.",
  story:
    "Digital threats move faster than ever, yet security tools often force people and teams to choose between complexity and safety. Mulverse Safe brings personal privacy and enterprise defense together in one calm, dependable experience.",
  vision:
    "Digital safety that protects every message, credential, device, and network—without compromising privacy or slowing anyone down.",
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
    "For individuals, Mulverse Safe inspects suspicious messages, links, calls, and QR codes right on the device, alongside Mulverse Pass for encrypted passwords, verification codes, and trusted digital legacy.",
    "For organizations, it unifies endpoint visibility, live network threat alerts, compliance auditing, and one-click agent deployment in a single command workspace.",
  ],
  features: [
    {
      title: "Mulverse Pass & Digital Legacy",
      description:
        "Encrypted vault for passwords, verification codes, private notes, and trusted emergency recovery.",
    },
    {
      title: "Instant Scam, Call & QR Shield",
      description:
        "Immediate on-device protection against phishing links, fraudulent messages, and suspicious calls.",
    },
    {
      title: "Unified Enterprise Defense",
      description:
        "Real-time device monitoring, network threat detection, software compliance checks, and rapid response.",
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
