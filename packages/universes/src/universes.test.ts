import { describe, expect, it } from "bun:test";
import {
  getUniverse,
  listUniverses,
  registerUniverse,
  resolveUniverseCssVars,
} from "./index.js";

describe("@mulverse/universes", () => {
  it("lists master and 4 flagship universes with distinct visual identities", () => {
    const all = listUniverses();
    expect(all.length).toBeGreaterThanOrEqual(5);
    const cryo = getUniverse("cryo-void");
    const toon = getUniverse("chroma-toon");
    expect(cryo.colors.accent10.hex).not.toBe(toon.colors.accent10.hex);
    expect(cryo.geometry.radiusControl).toBe("0px");
    expect(toon.geometry.radiusControl).toBe("9999px");
  });

  it("resolves isolated CSS variables per universe without mutating others", () => {
    const cryoVars = resolveUniverseCssVars(getUniverse("cryo-void"));
    const monoVars = resolveUniverseCssVars(getUniverse("monolith-mono"));
    expect(cryoVars["--primary"]).toBe("oklch(0.75 0.14 225)");
    expect(monoVars["--primary"]).toBe("oklch(0 0 0)");
  });

  it("supports registering unlimited custom universes without modifying core packages", () => {
    registerUniverse({
      id: "quantum-amber",
      code: "MV-U99",
      name: "Quantum Amber",
      nameAr: "العنبر الكمي",
      description: "Test custom universe",
      creativeConcept: "Amber prism",
      colorModes: ["dark"],
      defaultMode: "dark",
      colors: {
        dominant60: {
          name: "Void",
          hex: "#080602",
          oklch: "oklch(0.12 0.01 80)",
        },
        supporting30: {
          name: "Amber Dark",
          hex: "#1F1606",
          oklch: "oklch(0.22 0.04 80)",
        },
        accent10: {
          name: "Amber",
          hex: "#F59E0B",
          oklch: "oklch(0.77 0.16 70)",
        },
        foreground: {
          name: "Ivory",
          hex: "#FFFBEB",
          oklch: "oklch(0.98 0.02 95)",
        },
        accentForeground: {
          name: "Void",
          hex: "#080602",
          oklch: "oklch(0.12 0.01 80)",
        },
        border: "oklch(0.77 0.16 70 / 30%)",
      },
      typography: {
        displayEn: "Inter",
        bodyEn: "Inter",
        arabic: "IBM Plex Sans Arabic",
        mono: "JetBrains Mono",
      },
      markTreatment: { mode: "solid", fill: "#F59E0B" },
      geometry: { radiusControl: "4px", radiusCard: "8px", borderWidth: "1px" },
      motion: {
        easing: "ease-out",
        durationFast: "120ms",
        durationBase: "240ms",
        durationSlow: "480ms",
      },
      designRules: ["Test rule"],
    });
    expect(getUniverse("quantum-amber").code).toBe("MV-U99");
  });
});
