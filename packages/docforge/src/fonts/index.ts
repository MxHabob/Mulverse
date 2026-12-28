// ═══════════════════════════════════════════════════════════════
// @docforge/core — Supported Engine Fonts Registry
//
// Uses Mulverse system fonts (@mulverse/identity) & Mulverse Meridian.
// ═══════════════════════════════════════════════════════════════

export const DEFAULT_FONT_FAMILY = "IBM Plex Sans Arabic" as const;

export interface SupportedFontOption {
  id: string;
  label: string;
  value: string;
}

export const SUPPORTED_FONT_FAMILIES: readonly SupportedFontOption[] = [
  {
    id: "ibm-plex-sans-arabic",
    label: "IBM Plex Sans Arabic (النظام)",
    value: "IBM Plex Sans Arabic",
  },
  {
    id: "inter-variable",
    label: "Inter (System Sans)",
    value: "Inter Variable",
  },
  {
    id: "mv-text",
    label: "Mulverse Meridian Text",
    value: "MVText",
  },
  {
    id: "mv-display",
    label: "Mulverse Meridian Display",
    value: "MVDisplay",
  },
  {
    id: "mv-wide",
    label: "Mulverse Meridian Wide",
    value: "MVWide",
  },
  {
    id: "mv-arabic",
    label: "Mulverse Meridian Arabic",
    value: "MVArabic",
  },
  {
    id: "jetbrains-mono",
    label: "JetBrains Mono",
    value: "JetBrains Mono",
  },
] as const;

const LEGACY_FONT_ALIASES: Record<string, string> = {
  "noto sans arabic": "IBM Plex Sans Arabic",
  notosansarabic: "IBM Plex Sans Arabic",
  "dejavu sans": "Inter Variable",
  dejavusans: "Inter Variable",
  inter: "Inter Variable",
};

/**
 * Resolves any legacy or unsupported font family name to the closest
 * supported Mulverse system or Meridian font.
 */
export function resolveSupportedFontFamily(fontFamily?: string | null): string {
  if (!fontFamily) return DEFAULT_FONT_FAMILY;
  const normalized = fontFamily.trim();
  const match = SUPPORTED_FONT_FAMILIES.find(
    (f) => f.value.toLowerCase() === normalized.toLowerCase(),
  );
  if (match) return match.value;
  return LEGACY_FONT_ALIASES[normalized.toLowerCase()] ?? DEFAULT_FONT_FAMILY;
}
