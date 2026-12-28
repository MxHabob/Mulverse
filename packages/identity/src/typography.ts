/**
 * MULVERSE Typographic Identity System
 * Humanist, non-geometric, optically calibrated for both English (LTR) and Arabic (RTL)
 * across UI, long-form reading, social media posts, and editorial displays.
 */

export type TypographyRole =
  | "display"
  | "hero"
  | "heading"
  | "title"
  | "lead"
  | "body"
  | "eyebrow"
  | "caption"
  | "mono";

export type TypographyRoleSpec = {
  fontSize: string;
  fontWeight: number;
  lineHeightLtr: number;
  lineHeightRtl: number;
  letterSpacingLtr: string;
  letterSpacingRtl: string;
  textWrap?: "balance" | "pretty";
  maxMeasure?: string;
};

export const MULVERSE_TYPOGRAPHY = {
  families: {
    sansEn: '"Inter Variable", "IBM Plex Sans Arabic", system-ui, sans-serif',
    sansAr: '"IBM Plex Sans Arabic", "Inter Variable", system-ui, sans-serif',
    sansBilingual:
      '"Inter Variable", "IBM Plex Sans Arabic", system-ui, sans-serif',
    mono: '"JetBrains Mono Variable", ui-monospace, monospace',
  },
  roles: {
    display: {
      fontSize: "var(--text-display)",
      fontWeight: 600,
      lineHeightLtr: 1.04,
      lineHeightRtl: 1.22,
      letterSpacingLtr: "-0.035em",
      letterSpacingRtl: "0em",
      textWrap: "balance",
    },
    hero: {
      fontSize: "var(--text-hero)",
      fontWeight: 600,
      lineHeightLtr: 1.08,
      lineHeightRtl: 1.26,
      letterSpacingLtr: "-0.03em",
      letterSpacingRtl: "0em",
      textWrap: "balance",
    },
    heading: {
      fontSize: "var(--text-heading)",
      fontWeight: 600,
      lineHeightLtr: 1.14,
      lineHeightRtl: 1.3,
      letterSpacingLtr: "-0.025em",
      letterSpacingRtl: "0em",
      textWrap: "balance",
    },
    title: {
      fontSize: "var(--text-card)",
      fontWeight: 500,
      lineHeightLtr: 1.2,
      lineHeightRtl: 1.36,
      letterSpacingLtr: "-0.02em",
      letterSpacingRtl: "0em",
      textWrap: "balance",
    },
    lead: {
      fontSize: "var(--text-lead)",
      fontWeight: 400,
      lineHeightLtr: 1.55,
      lineHeightRtl: 1.72,
      letterSpacingLtr: "-0.01em",
      letterSpacingRtl: "0em",
      textWrap: "pretty",
      maxMeasure: "62ch",
    },
    body: {
      fontSize: "var(--text-body)",
      fontWeight: 400,
      lineHeightLtr: 1.6,
      lineHeightRtl: 1.78,
      letterSpacingLtr: "0em",
      letterSpacingRtl: "0em",
      textWrap: "pretty",
      maxMeasure: "68ch",
    },
    eyebrow: {
      fontSize: "var(--text-label)",
      fontWeight: 500,
      lineHeightLtr: 1.35,
      lineHeightRtl: 1.5,
      letterSpacingLtr: "0.08em",
      letterSpacingRtl: "0em",
    },
    caption: {
      fontSize: "var(--text-meta)",
      fontWeight: 500,
      lineHeightLtr: 1.4,
      lineHeightRtl: 1.55,
      letterSpacingLtr: "0.02em",
      letterSpacingRtl: "0em",
    },
    mono: {
      fontSize: "var(--text-label)",
      fontWeight: 500,
      lineHeightLtr: 1.45,
      lineHeightRtl: 1.45,
      letterSpacingLtr: "0.02em",
      letterSpacingRtl: "0em",
    },
  } satisfies Record<TypographyRole, TypographyRoleSpec>,
} as const;
