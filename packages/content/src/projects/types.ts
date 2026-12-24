export type ProjectMediaFrame = "standard" | "wide" | "compact";

export type ProjectMedia = {
  src: string;
  type: "image" | "video";
  size?: "small" | "big";
  frame?: ProjectMediaFrame;
  side?: "left" | "right";
  alt?: string;
  aspectRatio?: number;
};

export type ProjectPlatform = "Web" | "Desktop" | "Mobile";

export type ProjectId =
  | "authen"
  | "aqar-desk"
  | "orbis"
  | "pharsy"
  | "safar"
  | "painfx"
  | "malak-box"
  | "mlivent"
  | "cac-bank";

export type ProjectLink = {
  href: string;
  label: string;
};

export type ProjectLegalLinks = {
  terms?: string;
  privacy?: string;
};

export type ProjectFeature = {
  title: string;
  description: string;
};

export type ProjectContent = {
  id: ProjectId;
  title: string;
  logo: string;
  category: string;
  tags?: readonly string[];
  tagline: string;
  summary: string;
  story: string;
  vision: string;
  company: string;
  image: string;
  primary: string;
  secondary: string;
  platforms: ProjectPlatform[];
  liveLink?: string;
  xPostUrl?: string;
  links?: ProjectLink[];
  legalLinks?: ProjectLegalLinks;
  description: string[];
  features: ProjectFeature[];
  media: ProjectMedia[];
};
