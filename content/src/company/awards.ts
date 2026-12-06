export type CompanyAward = {
  id: string;
  organization: string;
  recognition: string;
  count: number;
};

export const awards = {
  isSample: false,
  items: [
    {
      id: "sample-01",
      organization: "AWARDS",
      recognition: "Digital Experience",
      count: 1,
    },
    {
      id: "sample-02",
      organization: "AWARDS",
      recognition: "Creative Technology",
      count: 1,
    },
    {
      id: "sample-03",
      organization: "AWARDS",
      recognition: "Interactive Design",
      count: 1,
    },
    {
      id: "sample-04",
      organization: "AWARDS",
      recognition: "Digital Product Innovation",
      count: 1,
    },
    {
      id: "sample-05",
      organization: "AWARDS",
      recognition: "User Experience",
      count: 1,
    },
    {
      id: "sample-06",
      organization: "AWARDS",
      recognition: "Digital Storytelling",
      count: 1,
    },
    {
      id: "sample-07",
      organization: "AWARDS",
      recognition: "Motion & Interaction",
      count: 1,
    },
    {
      id: "sample-08",
      organization: "AWARDS",
      recognition: "Visual Identity",
      count: 1,
    },
    {
      id: "sample-09",
      organization: "AWARDS",
      recognition: "Emerging Studio",
      count: 1,
    },
    {
      id: "sample-10",
      organization: "AWARDS",
      recognition: "Accessibility in Design",
      count: 1,
    },
  ] as const satisfies readonly CompanyAward[],
};
