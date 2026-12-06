import founder from "./founder";

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  placeholder?: boolean;
};

const founderMember: TeamMember = {
  id: founder.profile.slug,
  name: founder.profile.name,
  role: founder.profile.role,
};

const placeholderMembers: TeamMember[] = [1, 2, 3].map((number) => ({
  id: `team-member-${number}`,
  name: `Team member ${String(number).padStart(2, "0")}`,
  role: "Role pending confirmation",
  placeholder: true,
}));

export const teamMembers = [founderMember, ...placeholderMembers];
