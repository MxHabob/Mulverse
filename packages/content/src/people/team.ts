import founder from "./founder";

export type TeamMember = {
  id: string;
  name: string;
  nameAr: string;
  role: string;
  photo: string;
  placeholder?: boolean;
};

export const teamMembers: readonly TeamMember[] = [
  {
    id: founder.profile.slug,
    name: "Mohammed Abdullah",
    nameAr: "محمد عبدالله",
    role: "",
    photo: "/team/member-03.png",
  },
  {
    id: "mohammed-hassan",
    name: "Mohammed Hassan",
    nameAr: "محمد حسان",
    role: "",
    photo: "/team/member-02.png",
  },
  {
    id: "mohammed-abdulmalik",
    name: "Mohammed Abdulmalik",
    nameAr: "محمد عبدالملك",
    role: "",
    photo: "/team/member-05.png",
  },
  {
    id: "abdulrahim-almuhammadi",
    name: "Abdulrahim Al-Muhammadi",
    nameAr: "عبدالرحيم المحمدي",
    role: "",
    photo: "",
  },
  {
    id: "ahmed-hesham",
    name: "Ahmed Hesham",
    nameAr: "أحمد هشام",
    role: "",
    photo: "",
  },
];
