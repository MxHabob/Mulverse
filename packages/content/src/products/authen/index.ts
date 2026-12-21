import type { ProductContent } from "../types";
import { productMedia } from "../media";

const authen: ProductContent = {
  id: "authen",
  title: "Authen",
  category: "AI / Media Verification",
  summary:
    "An AI platform that helps users verify the authenticity of images and video.",
  company: "Mulverse",
  image: "/portfolio/authen/website.png",
  primary: "#171717",
  secondary: "#f3f3f3",
  platforms: ["Web", "Desktop", "Mobile"],
  links: [
    { href: "https://authen.io", label: "AUTHEN WEBSITE" },
    { href: "https://app.authen.io", label: "OPEN AUTHEN APP" },
  ],
  description: [
    "Authen uses AI-powered media analysis to help people assess whether images and videos are authentic.",
    "The website and application provide a connected experience across web, desktop, and mobile.",
  ],
  media: [
    {
      src: "/portfolio/authen/website.png",
      type: "image",
      size: "big",
      alt: "Authen website homepage",
      aspectRatio: 4 / 3,
    },
    {
      src: "/portfolio/authen/app.png",
      type: "image",
      size: "big",
      alt: "Authen app sign-in screen",
      aspectRatio: 4 / 3,
    },
  ],
};

export default authen;
