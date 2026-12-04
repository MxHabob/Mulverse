export type ServiceColor =
  | "green"
  | "darkblue"
  | "blue"
  | "orange"
  | "maroon"
  | "pink";
export type ServiceSticker = "camera" | "hand" | "heart" | "phone" | "smiley";

export type Profile = {
  slug: string;
  name: string;
  role: string;
  location: string;
  email: string;
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    videoSrc: string;
  };
  intro: { title: string; subtitle: string; description: string };
  contact: { availability: string; cta: string };
};

export type Service = {
  color: ServiceColor;
  sticker: ServiceSticker;
  title: string;
  services: string[];
};

export type Project = {
  slug: string;
  title: string;
  client: string;
  year: string;
  category: string;
  summary: string;
  image: string;
  url: string;
};

export type Links = {
  website: string;
  linkedin: string;
  github: string;
  whatsapp: string;
  instagram: string;
  twitter: string;
  telegram: string;
  behance: string;
  cv: string;
};

export type Media = {
  portrait: string;
  heroVideo: string;
  showreel: string;
  projectImages: string;
  whatsappQr: string;
};

export type PersonContent = {
  profile: Profile;
  services: Service[];
  projects: Project[];
  links: Links;
  media: Media;
};
