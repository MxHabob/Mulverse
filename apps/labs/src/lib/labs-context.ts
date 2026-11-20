export type LabsLocale = "en" | "ar";
export type LabsTheme = "light" | "dark";

export type LabsContext = {
  locale: {
    current: LabsLocale;
  };
  theme: {
    resolved: LabsTheme;
  };
};

export const LABS_CONTEXT = Symbol("labs-context");
