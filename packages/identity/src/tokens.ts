/**
 * MULVERSE Design Tokens — Layered Token Architecture
 * 1. Primitive Tokens (raw scales: spacing, sizing, radii, z-index, motion, breakpoints, raw colors)
 * 2. Brand Tokens (MULVERSE Master Identity values)
 * 3. Semantic Token Contract (theme-agnostic UI role keys)
 */

export const primitiveTokens = {
  colors: {
    black: { hex: "#050507", oklch: "oklch(0.11 0.005 264)" },
    pureBlack: { hex: "#000000", oklch: "oklch(0 0 0)" },
    white: { hex: "#FFFFFF", oklch: "oklch(1 0 0)" },
    paper: { hex: "#FAFAFA", oklch: "oklch(0.985 0 0)" },
    slate950: { hex: "#111216", oklch: "oklch(0.18 0.008 264)" },
    slate900: { hex: "#1A1B20", oklch: "oklch(0.22 0.01 264)" },
    slate800: { hex: "#23252D", oklch: "oklch(0.26 0.012 264)" },
    slate400: { hex: "#8C909C", oklch: "oklch(0.65 0.015 264)" },
    slate200: { hex: "#E6E8EC", oklch: "oklch(0.93 0.005 264)" },
    cobalt500: { hex: "#3857FF", oklch: "oklch(0.55 0.235 264)" },
    ember500: { hex: "#FF4D2D", oklch: "oklch(0.66 0.22 28)" },
    violet500: { hex: "#A855F7", oklch: "oklch(0.63 0.23 302)" },
    emerald500: { hex: "#10B981", oklch: "oklch(0.70 0.15 162)" },
    amber500: { hex: "#F59E0B", oklch: "oklch(0.77 0.16 70)" },
    crimson500: { hex: "#EF4444", oklch: "oklch(0.64 0.21 25)" },
    cyan500: { hex: "#06B6D4", oklch: "oklch(0.72 0.13 210)" },
  },
  spacing: {
    unit: "0.25rem",
    xs: "0.25rem",
    sm: "0.5rem",
    md: "1rem",
    lg: "1.5rem",
    xl: "2rem",
    "2xl": "3rem",
    "3xl": "4rem",
  },
  radius: {
    none: "0px",
    sm: "0px",
    md: "0px",
    lg: "0px",
    control: "0px",
    full: "9999px",
  },
  zIndex: {
    background: 0,
    content: 1,
    page: 2,
    scrollbar: 10,
    dropdown: 20,
    tooltip: 60,
    sheet: 70,
    popover: 90,
    modal: 100,
    toast: 110,
    accessibility: 120,
    noise: 9999,
  },
  motion: {
    durationFast: "120ms",
    durationNormal: "200ms",
    durationSlow: "320ms",
    durationPortal: "640ms",
    easeStandard: "cubic-bezier(0.2, 0, 0, 1)",
    easeEmphasized: "cubic-bezier(0.2, 0.8, 0.2, 1)",
    easeExpoOut: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
  breakpoints: {
    sm: "640px",
    md: "768px",
    lg: "812px",
    xl: "1280px",
    "2xl": "1536px",
  },
} as const;

export const brandTokens = {
  identity: {
    name: "MULVERSE",
    nameAr: "مالفيرس",
    legalName: "MULVERSE للتقنية والابتكار",
    legalNameEn: "MULVERSE Technology & Innovation",
    vision: "Limitless Possibilities.",
    mission: "Integrated Innovation.",
    essence: "Progress Through Integrated Innovation.",
    promise: "Building What Moves Humanity Forward.",
    tagline: "Infinite solutions. One universe.",
    differentiation: "Beyond Disciplines. Beyond Boundaries.",
    coreIdea: "A New Kind of Company.",
  },
  palette: {
    primary: primitiveTokens.colors.cobalt500,
    secondary: { hex: "#1E1E1E", oklch: "oklch(0.12 0 0)" },
    background: primitiveTokens.colors.pureBlack,
    foreground: primitiveTokens.colors.white,
    neutral: { hex: "#D1D1D1", oklch: "oklch(0.86 0 0)" },
    text: { hex: "#141414", oklch: "oklch(0.08 0 0)" },
    accentEmber: primitiveTokens.colors.ember500,
    accentViolet: primitiveTokens.colors.violet500,
  },
  typography: {
    fontSansEn: '"Mulverse Sans", system-ui, -apple-system, sans-serif',
    fontSansAr: '"Mulverse Sans", system-ui, sans-serif',
    fontMono:
      "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
} as const;

export const semanticTokenKeys = [
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--primary",
  "--primary-foreground",
  "--secondary",
  "--secondary-foreground",
  "--muted",
  "--muted-foreground",
  "--accent",
  "--accent-foreground",
  "--destructive",
  "--destructive-foreground",
  "--border",
  "--input",
  "--ring",
  "--radius",
  "--radius-control",
] as const;

export type SemanticTokenKey = (typeof semanticTokenKeys)[number];
