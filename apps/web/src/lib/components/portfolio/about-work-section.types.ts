export type AboutOption = {
  title: string;
  description: string;
};

export type CustomEngagementMode = "all" | "new" | "modernize";

export type CustomShape = "sphere" | "block" | "torus";

export type AboutCategory = {
  id: string;
  label: string;
  title: string;
  color: string;
  description: string;
  shape: CustomShape;
  modes: Exclude<CustomEngagementMode, "all">[];
  options: AboutOption[];
};
