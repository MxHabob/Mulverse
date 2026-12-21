import * as THREE from "three";

export type ExtractedPalette = {
  primary: THREE.Color;
  secondary: THREE.Color;
  glow: THREE.Color;
};

/**
 * Samples a loaded image on a tiny 16x16 offscreen canvas to extract
 * a balanced, luminance-guarded portal palette that harmonizes with any image.
 */
export function extractPaletteFromImage(
  image: HTMLImageElement | HTMLCanvasElement | undefined,
): ExtractedPalette | null {
  if (!image || typeof document === "undefined") return null;

  try {
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(image, 0, 0, 16, 16);
    const { data } = ctx.getImageData(0, 0, 16, 16);

    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;
    let bestSat = -1;
    let accentR = 90;
    let accentG = 140;
    let accentB = 255;

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3] ?? 255;
      if (a < 40) continue;
      const r = data[i] ?? 0;
      const g = data[i + 1] ?? 0;
      const b = data[i + 2] ?? 0;

      rSum += r;
      gSum += g;
      bSum += b;
      count += 1;

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      if (sat > bestSat && max > 45) {
        bestSat = sat;
        accentR = r;
        accentG = g;
        accentB = b;
      }
    }

    if (count === 0) return null;

    const avg = new THREE.Color(
      rSum / (count * 255),
      gSum / (count * 255),
      bSum / (count * 255),
    );
    const primary = avg.clone().multiplyScalar(0.28);
    const secondary = new THREE.Color(
      accentR / 255,
      accentG / 255,
      accentB / 255,
    );

    // Clamp overly dark or overly bright accents so portal rims never vanish or burn out
    const hsl = { h: 0, s: 0, l: 0 };
    secondary.getHSL(hsl);
    secondary.setHSL(
      hsl.h,
      Math.min(0.9, Math.max(0.35, hsl.s)),
      THREE.MathUtils.clamp(hsl.l, 0.38, 0.68),
    );

    const glow = secondary.clone().lerp(new THREE.Color("#ffffff"), 0.42);
    return { primary, secondary, glow };
  } catch {
    return null;
  }
}
