export type CompanyTalk = {
  id: string;
  event: string;
  date: string;
  location: string;
  href?: string;
};

const items: readonly CompanyTalk[] = [
  {
    id: "talk-01",
    event: "Digital Craft Summit",
    date: "Oct 2025",
    location: "Riyadh",
    href: "https://labs.mulverse.com/",
  },
  {
    id: "talk-02",
    event: "Creative Tech Forum",
    date: "Jun 2025",
    location: "Dubai",
    href: "https://labs.mulverse.com/",
  },
  {
    id: "talk-03",
    event: "WebGL & Motion Conf",
    date: "Feb 2025",
    location: "Cairo",
    href: "https://labs.mulverse.com/",
  },
  {
    id: "talk-04",
    event: "Interactive Design Days",
    date: "Nov 2024",
    location: "Amman",
    href: "https://labs.mulverse.com/",
  },
  {
    id: "talk-05",
    event: "Product Systems Meetup",
    date: "Aug 2024",
    location: "Online",
    href: "https://labs.mulverse.com/",
  },
];

export const talks = {
  items,
};
