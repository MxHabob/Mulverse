import type { ProjectContent } from "../types";
import { safeLegal } from "./legal";

const safe: ProjectContent = {
  id: "safe",
  title: "Mulverse Safe",
  logo: "/projects/safe/logo.svg",
  category: "Cybersecurity / Zero-Knowledge Defense",
  tags: ["Security", "Zero-Knowledge", "SaaS"],
  tagline:
    "Unified cybersecurity for individuals and enterprises — Zero-Knowledge vault, scam shield, and autonomous endpoint defense.",
  summary:
    "A full-stack cybersecurity platform combining local-first mobile protection (phishing/QR shield, Zero-Knowledge password vault, 2FA, and Digital Legacy) with enterprise Zeek, packet capture, and endpoint defense.",
  story:
    "Mulverse Safe was engineered to bridge the gap between everyday personal digital safety and enterprise-grade SOC defense—delivering Zero-Knowledge privacy for individuals and real-time protocol inspection for organizations.",
  vision:
    "Digital security that protects every message, credential, and network without compromising user privacy or data sovereignty.",
  company: "Mulverse",
  image: "/projects/safe/logo.svg",
  primary: "#D32F2F",
  secondary: "#FDECEC",
  platforms: ["Web", "Desktop", "Mobile"],
  legalLinks: {
    terms: "/p/safe/terms",
    privacy: "/p/safe/privacy",
  },
  legal: safeLegal,
  description: [
    "Mulverse Safe protects mobile users with instant on-device scam SMS, phishing URL, and QR inspection backed by signed Ed25519 rule bundles, alongside Mulverse Pass—a Zero-Knowledge password manager, 2FA authenticator, and 2-of-3 Shamir Digital Legacy system.",
    "For enterprises, Mulverse Safe provides a clean-architecture Rust defense server, desktop Tauri control host, Zeek protocol alerts, full packet capture sessions, and automated incident response.",
  ],
  features: [
    {
      title: "Mulverse Pass & Digital Legacy",
      description:
        "Zero-Knowledge password vault, TOTP 2FA authenticator, secret notes, and 2-of-3 Shamir Digital Legacy recovery.",
    },
    {
      title: "On-Device Scam, Link & QR Shield",
      description:
        "Zero-latency local evaluation paired with cloud risk enrichment using signed Ed25519 protection rule bundles.",
    },
    {
      title: "Enterprise Zeek & Endpoint Defense",
      description:
        "Real-time network protocol inspection, packet capture sessions, and coordinated incident response across endpoints.",
    },
  ],
  media: [],
};

export default safe;
