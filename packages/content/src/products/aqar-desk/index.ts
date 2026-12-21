import type { ProductContent } from "../types";

const aqarDesk: ProductContent = {
  id: "aqar-desk",
  title: "AqarDesk",
  category: "Real Estate / Property Management",
  summary:
    "A real-estate product for discovering listings and managing properties across web, desktop, and mobile.",
  company: "Mulverse",
  image: "/portfolio/aqar-desk/website.png",
  primary: "#171717",
  secondary: "#f4c400",
  platforms: ["Web", "Desktop", "Mobile"],
  liveLink: "https://aqar-desk.vercel.app/",
  description: [
    "AqarDesk brings property discovery and property operations together in one real-estate product.",
    "Its web experience helps people explore listings, while the desktop and mobile versions support managing properties, units, tenants, contracts, and payments.",
  ],
  media: [
    {
      src: "/portfolio/aqar-desk/website.png",
      type: "image",
      size: "big",
      alt: "AqarDesk real-estate website homepage",
      aspectRatio: 4 / 3,
    },
  ],
};

export default aqarDesk;
