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

export type ProjectLegalLocale = "en" | "ar";

export type ProjectLegalSection = {
  heading: string;
  paragraphs?: readonly string[];
  bullets?: readonly string[];
};

export type ProjectLegalDocumentCopy = {
  eyebrow: string;
  title: string;
  lead: string;
  sections: readonly ProjectLegalSection[];
};

export type ProjectLegalDocumentSet = {
  effectiveDate: string;
  version: string;
  terms: Record<ProjectLegalLocale, ProjectLegalDocumentCopy>;
  privacy: Record<ProjectLegalLocale, ProjectLegalDocumentCopy>;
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
  legal: ProjectLegalDocumentSet;
  description: string[];
  features: ProjectFeature[];
  media: ProjectMedia[];
};
