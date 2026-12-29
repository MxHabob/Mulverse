import type { ProjectContent } from "../types";
import { authenLegal } from "./legal";

const authen: ProjectContent = {
  id: "authen",
  title: "Authen",
  logo: "/projects/authen/logo.svg",
  category: "AI / Media Verification",
  tags: ["AI", "Product", "Security"],
  tagline: "See beyond the fake.",
  summary:
    "An AI deepfake detection and digital identity verification platform distinguishing real people and authentic media from synthetic manipulation.",
  story:
    "When synthetic media became faster than the human eye, passwords and basic checks stopped being enough. Authen was built to protect digital trust and detect visual and audio manipulation in real time.",
  vision:
    "A digital world where the authenticity of every image, video, and voice is verified instantly—without friction for real users.",
  company: "Mulverse",
  image: "/projects/authen/dashboard.png",
  primary: "#171717",
  secondary: "#f3f3f3",
  platforms: ["Web", "Desktop", "Mobile"],
  legal: authenLegal,
  links: [
    { href: "https://authen.mulverse.com/", label: "AUTHEN WEBSITE" },
    { href: "https://app-authen.mulverse.com/", label: "OPEN AUTHEN APP" },
  ],
  description: [
    "Authen combines multi-layer neural inspection with forensic metadata analysis to help people verify whether images and videos are authentic or AI-generated.",
    "From rapid mobile checks to deep desktop security reviews, every surface shares one continuous verification workflow.",
  ],
  features: [
    {
      title: "Deepfake Detection",
      description:
        "Frame-by-frame photo and video inspection detecting synthetic manipulation with up to 96% accuracy.",
    },
    {
      title: "Visual Evidence Heatmaps",
      description:
        "Highlights manipulated regions visually so reviewers see what was detected and why.",
    },
    {
      title: "Multi-Layer Biometrics",
      description:
        "Combines face liveness, iris analysis, voice biometrics, and age estimation against impersonation.",
    },
  ],
  media: [
    {
      src: "/projects/authen/dashboard.png",
      type: "image",
      frame: "wide",
      alt: "Authen verification workspace showing flagged media review",
      aspectRatio: 3010 / 1958,
    },
    {
      src: "/projects/authen/cover.png",
      type: "image",
      frame: "wide",
      alt: "Authen brand identity and vision cover",
      aspectRatio: 16 / 9,
    },
    {
      src: "/projects/authen/architecture-tracks.png",
      type: "image",
      frame: "standard",
      alt: "Authen multi-branch detection algorithm routing architecture",
      aspectRatio: 800 / 479,
    },
    {
      src: "/projects/authen/neural-network.jpg",
      type: "image",
      frame: "standard",
      alt: "Authen multi-layer neural network activation flow",
      aspectRatio: 16 / 9,
    },
    {
      src: "/projects/authen/website.png",
      type: "image",
      frame: "standard",
      alt: "Authen web platform overview",
      aspectRatio: 4 / 3,
    },
    {
      src: "/projects/authen/app.png",
      type: "image",
      frame: "standard",
      alt: "Authen application sign-in experience",
      aspectRatio: 4 / 3,
    },
    {
      src: "/projects/authen/mobile-result.png",
      type: "image",
      frame: "compact",
      alt: "Authen mobile authenticity result and share view",
      aspectRatio: 597 / 1280,
    },
    {
      src: "/projects/authen/mobile-feed.png",
      type: "image",
      frame: "compact",
      alt: "Authen mobile media feed with real and fake badges",
      aspectRatio: 597 / 1280,
    },
  ],
};

export default authen;
