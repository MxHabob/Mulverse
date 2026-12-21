import { describe, expect, it } from "bun:test";
import {
  MULVERSE_MARK,
  MULVERSE_TYPOGRAPHY,
  brandTokens,
  getMulverseMarkSvg,
  primitiveTokens,
  semanticTokenKeys,
} from "./index.js";

describe("@mulverse/identity", () => {
  it("preserves the invariant 277x367 Master Mark silhouette", () => {
    expect(MULVERSE_MARK.viewBox).toBe("0 0 277 367");
    expect(MULVERSE_MARK.width).toBe(277);
    expect(MULVERSE_MARK.height).toBe(367);
    expect(MULVERSE_MARK.path.startsWith("M120.301 357.148")).toBe(true);
    expect(getMulverseMarkSvg("#FFFFFF")).toContain('viewBox="0 0 277 367"');
  });

  it("exposes layered primitive, brand, and semantic token definitions", () => {
    expect(brandTokens.identity.name).toBe("MULVERSE");
    expect(brandTokens.identity.nameAr).toBe("مالفيرس");
    expect(primitiveTokens.colors.cobalt500.oklch).toBe(
      "oklch(0.55 0.235 264)",
    );
    expect(semanticTokenKeys).toContain("--background");
    expect(semanticTokenKeys).toContain("--primary");
  });

  it("defines optically calibrated bilingual humanist typography", () => {
    expect(MULVERSE_TYPOGRAPHY.families.sansEn).toContain("Mulverse Sans");
    expect(MULVERSE_TYPOGRAPHY.families.sansAr).toContain("Mulverse Sans");
    expect(MULVERSE_TYPOGRAPHY.roles.display.letterSpacingRtl).toBe("0em");
    expect(MULVERSE_TYPOGRAPHY.roles.body.lineHeightRtl).toBeGreaterThan(
      MULVERSE_TYPOGRAPHY.roles.body.lineHeightLtr,
    );
  });
});
