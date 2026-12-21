export type BuiltinUniverseId =
  | "master"
  | "cryo-void"
  | "solar-ember"
  | "monolith-mono"
  | "chroma-toon";

export type UniverseId = BuiltinUniverseId | (string & {});

export type UniverseColorToken = {
  name: string;
  hex: string;
  oklch: string;
};

export type UniverseMarkTreatment = {
  mode: "solid" | "gradient" | "wireframe" | "cel-shaded";
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  shadowOffset?: { x: number; y: number; color: string };
};

export type UniverseDefinition = {
  id: UniverseId;
  code: string;
  name: string;
  nameAr: string;
  description: string;
  creativeConcept: string;
  colorModes: readonly ("dark" | "light")[];
  defaultMode: "dark" | "light";
  colors: {
    dominant60: UniverseColorToken;
    supporting30: UniverseColorToken;
    accent10: UniverseColorToken;
    foreground: UniverseColorToken;
    accentForeground: UniverseColorToken;
    border: string;
  };
  typography: {
    displayEn: string;
    bodyEn: string;
    arabic: string;
    mono: string;
  };
  markTreatment: UniverseMarkTreatment;
  geometry: {
    radiusControl: string;
    radiusCard: string;
    borderWidth: string;
  };
  motion: {
    easing: string;
    durationFast: string;
    durationBase: string;
    durationSlow: string;
  };
  designRules: readonly string[];
};
