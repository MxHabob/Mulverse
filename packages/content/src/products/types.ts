export type ProductMediaFrame = "standard" | "wide" | "compact";

export type ProductMedia = {
  src: string;
  type: "image" | "video";
  size?: "small" | "big";
  frame?: ProductMediaFrame;
  side?: "left" | "right";
  alt?: string;
  aspectRatio?: number;
};

export type ProductPlatform = "Web" | "Desktop" | "Mobile";
export type ProductId =
  | "authen"
  | "aqar-desk"
  | "orbis"
  | "pharsy"
  | "safar"
  | "painfx";

export type ProductLink = {
  href: string;
  label: string;
};

export type ProductLegalLinks = {
  terms?: string;
  privacy?: string;
};

export type ProductContent = {
  id: ProductId;
  title: string;
  category: string;
  summary: string;
  company: string;
  image: string;
  primary: string;
  secondary: string;
  platforms: ProductPlatform[];
  liveLink?: string;
  links?: ProductLink[];
  legalLinks?: ProductLegalLinks;
  description: string[];
  media: ProductMedia[];
};
