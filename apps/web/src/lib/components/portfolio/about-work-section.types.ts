export type AboutOption = {
  title: string;
  description: string;
};

export type AboutCategory = {
  label: string;
  title: string;
  color: string;
  description: string;
  options: AboutOption[];
};
