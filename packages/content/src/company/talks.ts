export type CompanyTalk = {
  id: string;
  event: string;
  date: string;
  location: string;
};

export const talks = {
  items: [
    {
      id: "talk-01",
      event: "Digital Craft Summit",
      date: "Oct 2025",
      location: "Riyadh",
    },
    {
      id: "talk-02",
      event: "Creative Tech Forum",
      date: "Jun 2025",
      location: "Dubai",
    },
    {
      id: "talk-03",
      event: "WebGL & Motion Conf",
      date: "Feb 2025",
      location: "Cairo",
    },
    {
      id: "talk-04",
      event: "Interactive Design Days",
      date: "Nov 2024",
      location: "Amman",
    },
    {
      id: "talk-05",
      event: "Product Systems Meetup",
      date: "Aug 2024",
      location: "Online",
    },
  ] as const satisfies readonly CompanyTalk[],
};
