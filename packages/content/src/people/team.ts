import founder from "./founder";

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  photo: string;
  placeholder?: boolean;
};

const founderMember: TeamMember = {
  id: founder.profile.slug,
  name: founder.profile.name,
  role: founder.profile.role,
  photo: "/team/member-01.png",
};

const placeholderMembers: TeamMember[] = [1, 2, 3].map((number) => ({
  id: `team-member-${number}`,
  name: `Team member ${String(number).padStart(2, "0")}`,
  role: "Role pending confirmation",
  photo: `/team/member-${String(number + 1).padStart(2, "0")}.png`,
  placeholder: true,
}));

export const teamMembers = [founderMember, ...placeholderMembers];
