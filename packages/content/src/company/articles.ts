export type CompanyArticle = {
  id: string;
  publication: string;
  title: string;
  href?: string;
};

const items: readonly CompanyArticle[] = [
  {
    id: "article-01",
    publication: "Mulverse Lab",
    title: "Designing Spatial Digital Ecosystems",
    href: "https://labs.mulverse.com/",
  },
  {
    id: "article-02",
    publication: "Engineering Journal",
    title: "Real-Time WebGL & Creative Systems",
    href: "https://labs.mulverse.com/",
  },
  {
    id: "article-03",
    publication: "Design Notes",
    title: "Crafting Tactile Interfaces at Scale",
    href: "https://labs.mulverse.com/",
  },
];

export const articles = {
  items,
};
