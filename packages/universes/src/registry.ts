import type {
  BuiltinUniverseId,
  UniverseDefinition,
  UniverseId,
} from "./types.js";

const builtinUniverses: Record<BuiltinUniverseId, UniverseDefinition> = {
  master: {
    id: "master",
    code: "MV-U00",
    name: "MULVERSE Master",
    nameAr: "مالفيرس الأم",
    description: "Nordic Dimensional Minimalism — the unifying parent reality.",
    creativeConcept:
      "Scandinavian architectural clarity fused with deep cosmic contrast.",
    colorModes: ["light", "dark"],
    defaultMode: "dark",
    colors: {
      dominant60: {
        name: "Void Black",
        hex: "#050507",
        oklch: "oklch(0.11 0.005 264)",
      },
      supporting30: {
        name: "Obsidian Slate",
        hex: "#111216",
        oklch: "oklch(0.18 0.008 264)",
      },
      accent10: {
        name: "Singularity Cobalt",
        hex: "#3857FF",
        oklch: "oklch(0.55 0.235 264)",
      },
      foreground: { name: "Pure White", hex: "#FFFFFF", oklch: "oklch(1 0 0)" },
      accentForeground: {
        name: "Pure White",
        hex: "#FFFFFF",
        oklch: "oklch(1 0 0)",
      },
      border: "oklch(1 0 0 / 18%)",
    },
    typography: {
      displayEn: '"Mulverse Sans", system-ui, sans-serif',
      bodyEn: '"Mulverse Sans", system-ui, sans-serif',
      arabic: '"Mulverse Sans", system-ui, sans-serif',
      mono: "ui-monospace, SFMono-Regular, monospace",
    },
    markTreatment: { mode: "solid", fill: "currentColor" },
    geometry: { radiusControl: "0px", radiusCard: "0px", borderWidth: "1px" },
    motion: {
      easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      durationFast: "120ms",
      durationBase: "240ms",
      durationSlow: "640ms",
    },
    designRules: [
      "Maintain sharp 0px structural corners.",
      "Preserve generous negative space and 1px hairline grids.",
    ],
  },
  "cryo-void": {
    id: "cryo-void",
    code: "MV-U01",
    name: "Cryo Void",
    nameAr: "عالم الفراغ الجليدي",
    description:
      "Sub-zero architectural reality of refractive glacial glass and laser-frost telemetry.",
    creativeConcept:
      "Crystalline 45-degree facets and translucent ice luminance.",
    colorModes: ["dark"],
    defaultMode: "dark",
    colors: {
      dominant60: {
        name: "Arctic Abyss",
        hex: "#040B12",
        oklch: "oklch(0.14 0.02 240)",
      },
      supporting30: {
        name: "Glacial Slate",
        hex: "#0D2133",
        oklch: "oklch(0.24 0.04 240)",
      },
      accent10: {
        name: "Laser Frost",
        hex: "#38BDF8",
        oklch: "oklch(0.75 0.14 225)",
      },
      foreground: {
        name: "Ice White",
        hex: "#EAF7FF",
        oklch: "oklch(0.97 0.02 225)",
      },
      accentForeground: {
        name: "Arctic Abyss",
        hex: "#040B12",
        oklch: "oklch(0.14 0.02 240)",
      },
      border: "oklch(0.75 0.14 225 / 26%)",
    },
    typography: {
      displayEn: '"Space Grotesk", "Inter Variable", sans-serif',
      bodyEn: '"Inter Variable", sans-serif',
      arabic: '"IBM Plex Sans Arabic", sans-serif',
      mono: '"JetBrains Mono", monospace',
    },
    markTreatment: {
      mode: "gradient",
      fill: "#38BDF8",
      stroke: "#EAF7FF",
      strokeWidth: 2,
    },
    geometry: { radiusControl: "0px", radiusCard: "0px", borderWidth: "1px" },
    motion: {
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      durationFast: "180ms",
      durationBase: "420ms",
      durationSlow: "900ms",
    },
    designRules: [
      "Use icy cyan refraction borders and crisp 0px facets.",
      "Never introduce warm amber or organic curves.",
    ],
  },
  "solar-ember": {
    id: "solar-ember",
    code: "MV-U02",
    name: "Solar Ember",
    nameAr: "عالم الجمر الشمسي",
    description:
      "Organic high-energy plasma realm inspired by solar eclipses and living thermal currents.",
    creativeConcept:
      "Dark volcanic obsidian lit by molten coral eclipse horizons.",
    colorModes: ["dark"],
    defaultMode: "dark",
    colors: {
      dominant60: {
        name: "Volcanic Obsidian",
        hex: "#0D0605",
        oklch: "oklch(0.13 0.02 25)",
      },
      supporting30: {
        name: "Basalt Ember",
        hex: "#26120E",
        oklch: "oklch(0.22 0.04 28)",
      },
      accent10: {
        name: "Solar Flare",
        hex: "#FF4D2D",
        oklch: "oklch(0.66 0.22 28)",
      },
      foreground: {
        name: "Corona Cream",
        hex: "#FFF3EC",
        oklch: "oklch(0.97 0.02 45)",
      },
      accentForeground: {
        name: "Pure White",
        hex: "#FFFFFF",
        oklch: "oklch(1 0 0)",
      },
      border: "oklch(0.66 0.22 28 / 30%)",
    },
    typography: {
      displayEn: '"Syne", "Inter Variable", sans-serif',
      bodyEn: '"Inter Variable", sans-serif',
      arabic: '"IBM Plex Sans Arabic", sans-serif',
      mono: '"JetBrains Mono", monospace',
    },
    markTreatment: { mode: "gradient", fill: "#FF4D2D" },
    geometry: {
      radiusControl: "0.75rem",
      radiusCard: "1.5rem",
      borderWidth: "1px",
    },
    motion: {
      easing: "cubic-bezier(0.34, 1.2, 0.64, 1)",
      durationFast: "200ms",
      durationBase: "480ms",
      durationSlow: "950ms",
    },
    designRules: ["Favor organic curved radii and warm radial horizon glows."],
  },
  "monolith-mono": {
    id: "monolith-mono",
    code: "MV-U03",
    name: "Monolith Mono",
    nameAr: "عالم المونوليث الأحادي",
    description:
      "Zero-chroma Swiss-Nordic typographic reality governed purely by ink and archival paper.",
    creativeConcept:
      "1-bit brutalist grid discipline with zero chromatic distraction.",
    colorModes: ["light"],
    defaultMode: "light",
    colors: {
      dominant60: {
        name: "Archival Paper",
        hex: "#F4F4F0",
        oklch: "oklch(0.96 0.005 100)",
      },
      supporting30: {
        name: "Concrete Ash",
        hex: "#D4D4CE",
        oklch: "oklch(0.86 0.006 100)",
      },
      accent10: { name: "Pure Ink", hex: "#000000", oklch: "oklch(0 0 0)" },
      foreground: { name: "Pure Ink", hex: "#000000", oklch: "oklch(0 0 0)" },
      accentForeground: {
        name: "Archival Paper",
        hex: "#F4F4F0",
        oklch: "oklch(0.96 0.005 100)",
      },
      border: "#000000",
    },
    typography: {
      displayEn: '"IBM Plex Mono", ui-monospace, monospace',
      bodyEn: '"IBM Plex Mono", ui-monospace, monospace',
      arabic: '"IBM Plex Sans Arabic", sans-serif',
      mono: '"IBM Plex Mono", ui-monospace, monospace',
    },
    markTreatment: {
      mode: "wireframe",
      fill: "none",
      stroke: "#000000",
      strokeWidth: 5,
    },
    geometry: { radiusControl: "0px", radiusCard: "0px", borderWidth: "2px" },
    motion: {
      easing: "steps(4, end)",
      durationFast: "80ms",
      durationBase: "160ms",
      durationSlow: "320ms",
    },
    designRules: [
      "Zero chromatic color allowed.",
      "All surfaces use crisp 2px solid black ink borders.",
    ],
  },
  "chroma-toon": {
    id: "chroma-toon",
    code: "MV-U04",
    name: "Chroma Toon",
    nameAr: "عالم الكرتون اللوني",
    description:
      "Cel-shaded cartoon dimension with bold ink outlines, hard offset shadows, and pop-art pigments.",
    creativeConcept:
      "Playful elastic physics and unapologetic comic-panel contrast.",
    colorModes: ["light"],
    defaultMode: "light",
    colors: {
      dominant60: {
        name: "Comic Cream",
        hex: "#FFFBEB",
        oklch: "oklch(0.98 0.02 95)",
      },
      supporting30: {
        name: "Acid Lime",
        hex: "#BEF264",
        oklch: "oklch(0.89 0.18 128)",
      },
      accent10: {
        name: "Electric Magenta",
        hex: "#FF2E93",
        oklch: "oklch(0.65 0.26 355)",
      },
      foreground: {
        name: "Toon Ink",
        hex: "#18181B",
        oklch: "oklch(0.21 0.006 285)",
      },
      accentForeground: {
        name: "Comic Cream",
        hex: "#FFFBEB",
        oklch: "oklch(0.98 0.02 95)",
      },
      border: "#18181B",
    },
    typography: {
      displayEn: '"Fredoka", "Plus Jakarta Sans", sans-serif',
      bodyEn: '"Plus Jakarta Sans", sans-serif',
      arabic: '"Cairo", "IBM Plex Sans Arabic", sans-serif',
      mono: '"JetBrains Mono", monospace',
    },
    markTreatment: {
      mode: "cel-shaded",
      fill: "#FF2E93",
      stroke: "#18181B",
      strokeWidth: 6,
      shadowOffset: { x: 10, y: 10, color: "#18181B" },
    },
    geometry: {
      radiusControl: "9999px",
      radiusCard: "1.25rem",
      borderWidth: "3px",
    },
    motion: {
      easing: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      durationFast: "140ms",
      durationBase: "280ms",
      durationSlow: "520ms",
    },
    designRules: [
      "Use pill controls and rounded panels with bold 3px ink outlines.",
    ],
  },
};

const customUniverses = new Map<string, UniverseDefinition>();

export function registerUniverse(
  definition: UniverseDefinition,
): UniverseDefinition {
  customUniverses.set(definition.id, definition);
  return definition;
}

export function getUniverse(id: UniverseId): UniverseDefinition {
  if (id in builtinUniverses) {
    return builtinUniverses[id as BuiltinUniverseId];
  }
  const custom = customUniverses.get(id);
  if (!custom) {
    throw new Error(
      `Unknown MULVERSE universe "${id}". Register it via registerUniverse() first.`,
    );
  }
  return custom;
}

export function listUniverses(): UniverseDefinition[] {
  return [...Object.values(builtinUniverses), ...customUniverses.values()];
}
