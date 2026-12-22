export type CompanySocialLink = {
  name: string;
  url: string;
};

export type CompanyContact = {
  generalEmail: string;
  businessEmail: string;
  whatsapp: {
    number: string;
    url: string;
  };
};

export type CompanyWorkCategory = {
  label: string;
  title: string;
  color: string;
  description: string;
  options: { title: string; description: string }[];
};

export type CompanyContent = {
  name: string;
  category: string;
  tagline: string;
  description: string;
  vision: string;
  aboutTitle: string[];
  homeDescription: string;
  aboutQuote: string;
  aboutDescription: string;
  footerInvitation: string[];
  services: CompanyWorkCategory[];
  process: CompanyWorkCategory[];
  contact: CompanyContact;
  socialLinks: CompanySocialLink[];
};
