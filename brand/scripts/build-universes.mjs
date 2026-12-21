import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("/data/projects/Mulverse/node_modules/.bun/sharp@0.35.6+edf16661289b0c7a/node_modules/sharp");

const ROOT = "/data/projects/Mulverse/brand";
const origSvg = fs.readFileSync(
  path.join(ROOT, "master/logos/svg/mulverse-mark-original.svg"),
  "utf8",
);
const MARK_PATH = origSvg.match(/<path d="([^"]+)"/)[1];

async function svgToPng(svgPath, pngPath, width) {
  fs.mkdirSync(path.dirname(pngPath), { recursive: true });
  await sharp(Buffer.from(fs.readFileSync(svgPath, "utf8")), { density: 300 })
    .resize({ width })
    .png()
    .toFile(pngPath);
}

const UNIVERSES = [
  {
    dir: "01-cryo-void",
    code: "MV-U01",
    nameEn: "Cryo Void",
    nameAr: "عالم الفراغ الجليدي",
    archetype: "The Sage (60%) · The Magician (40%)",
    premise:
      "A sub-zero architectural reality of refractive glacial glass, razor-sharp 45-degree crystalline facets, and laser-frost telemetry.",
    personality: [
      "Crystalline",
      "Sub-Zero",
      "Refractive",
      "Silent",
      "Hyper-Precise",
    ],
    markTreatment:
      "Translucent glacial gradient fill (#E0F4FF to #38BDF8) with crisp 1.5px ice-rim stroke.",
    colors: {
      dom60: {
        name: "Arctic Abyss",
        hex: "#040B12",
        rgb: "rgb(4, 11, 18)",
        hsl: "hsl(210, 64%, 4%)",
        oklch: "oklch(0.14 0.02 240)",
      },
      sup30: {
        name: "Glacial Slate",
        hex: "#0D2133",
        rgb: "rgb(13, 33, 51)",
        hsl: "hsl(208, 59%, 13%)",
        oklch: "oklch(0.24 0.04 240)",
      },
      acc10: {
        name: "Laser Frost",
        hex: "#38BDF8",
        rgb: "rgb(56, 189, 248)",
        hsl: "hsl(199, 93%, 60%)",
        oklch: "oklch(0.75 0.14 225)",
      },
      fg: {
        name: "Ice White",
        hex: "#EAF7FF",
        rgb: "rgb(234, 247, 255)",
        hsl: "hsl(203, 100%, 96%)",
        oklch: "oklch(0.97 0.02 225)",
      },
    },
    contrast: "17.4:1 (WCAG AAA)",
    fonts: {
      displayEn: "Space Grotesk",
      bodyEn: "Inter",
      arabic: "IBM Plex Sans Arabic",
      mono: "JetBrains Mono",
    },
    geometry: {
      radius: "0px (45° chamfered corners)",
      border: "1px solid rgba(56, 189, 248, 0.25)",
    },
    motion: {
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fast: "180ms",
      base: "420ms",
      slow: "900ms",
      behavior: "Slow crystalline glide with subtle frost-blur settle.",
    },
    markSvg: `<svg width="277" height="367" viewBox="0 0 277 367" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="cryoGrad" x1="0" y1="0" x2="277" y2="367" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#EAF7FF" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="#7DD3FC" stop-opacity="0.8"/>
      <stop offset="100%" stop-color="#0284C7" stop-opacity="0.9"/>
    </linearGradient>
  </defs>
  <path d="${MARK_PATH}" fill="url(#cryoGrad)" stroke="#EAF7FF" stroke-width="2"/>
</svg>`,
    posterSvg: `<svg width="800" height="1000" viewBox="0 0 800 1000" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="cryoGlow" cx="50%" cy="42%" r="50%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.32"/>
      <stop offset="60%" stop-color="#0D2133" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#040B12" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cryoMark" x1="0" y1="0" x2="277" y2="367" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#EAF7FF"/>
      <stop offset="100%" stop-color="#38BDF8"/>
    </linearGradient>
  </defs>
  <rect width="800" height="1000" fill="#040B12"/>
  <rect width="800" height="1000" fill="url(#cryoGlow)"/>
  <!-- Crystalline 45-deg refraction lines -->
  <g stroke="#38BDF8" stroke-opacity="0.16" stroke-width="1">
    <line x1="0" y1="300" x2="300" y2="0"/><line x1="500" y1="1000" x2="800" y2="700"/>
    <line x1="120" y1="0" x2="120" y2="1000"/><line x1="680" y1="0" x2="680" y2="1000"/>
    <polygon points="400,140 620,420 400,700 180,420" fill="none" stroke-opacity="0.25"/>
  </g>
  <!-- Top Anchor Strip -->
  <text x="56" y="64" fill="#38BDF8" font-family="JetBrains Mono, monospace" font-size="13" letter-spacing="0.18em">MULVERSE // MV-U01 · CRYO VOID</text>
  <text x="744" y="64" text-anchor="end" fill="#7DD3FC" font-family="IBM Plex Sans Arabic, sans-serif" font-size="14">عالم الفراغ الجليدي</text>
  <line x1="56" y1="84" x2="744" y2="84" stroke="#0D2133" stroke-width="1.5"/>
  <!-- Mark -->
  <g transform="translate(261, 225) scale(1.0)">
    <path d="${MARK_PATH}" fill="url(#cryoMark)" stroke="#EAF7FF" stroke-width="2"/>
  </g>
  <!-- Typography Specimen -->
  <text x="56" y="790" fill="#EAF7FF" font-family="Space Grotesk, Inter, sans-serif" font-size="64" font-weight="600" letter-spacing="-0.03em">CRYO VOID</text>
  <text x="56" y="838" fill="#7DD3FC" font-family="Inter, sans-serif" font-size="18">Refractive sub-zero architecture. Zero thermal noise.</text>
  <!-- Bottom Anchor -->
  <line x1="56" y1="900" x2="744" y2="900" stroke="#0D2133" stroke-width="1.5"/>
  <text x="56" y="936" fill="#38BDF8" font-family="JetBrains Mono, monospace" font-size="12" letter-spacing="0.15em">A MULVERSE UNIVERSE</text>
  <text x="744" y="936" text-anchor="end" fill="#7DD3FC" font-family="JetBrains Mono, monospace" font-size="12">60% #040B12 · 30% #0D2133 · 10% #38BDF8</text>
</svg>`,
  },
  {
    dir: "02-solar-ember",
    code: "MV-U02",
    nameEn: "Solar Ember",
    nameAr: "عالم الجمر الشمسي",
    archetype: "The Magician (55%) · The Creator (45%)",
    premise:
      "An organic, high-energy plasma realm inspired by solar eclipses, gravitational horizons, and living thermal currents.",
    personality: ["Organic", "Radiant", "Viscous", "Dramatic", "Atmospheric"],
    markTreatment:
      "Molten solar gradient (#FFF1E6 -> #FF4D2D -> #9A1B0C) with soft corona bloom.",
    colors: {
      dom60: {
        name: "Volcanic Obsidian",
        hex: "#0D0605",
        rgb: "rgb(13, 6, 5)",
        hsl: "hsl(9, 44%, 4%)",
        oklch: "oklch(0.13 0.02 25)",
      },
      sup30: {
        name: "Basalt Ember",
        hex: "#26120E",
        rgb: "rgb(38, 18, 14)",
        hsl: "hsl(10, 46%, 10%)",
        oklch: "oklch(0.22 0.04 28)",
      },
      acc10: {
        name: "Solar Flare",
        hex: "#FF4D2D",
        rgb: "rgb(255, 77, 45)",
        hsl: "hsl(9, 100%, 59%)",
        oklch: "oklch(0.66 0.22 28)",
      },
      fg: {
        name: "Corona Cream",
        hex: "#FFF3EC",
        rgb: "rgb(255, 243, 236)",
        hsl: "hsl(22, 100%, 96%)",
        oklch: "oklch(0.97 0.02 45)",
      },
    },
    contrast: "18.1:1 (WCAG AAA)",
    fonts: {
      displayEn: "Syne",
      bodyEn: "Inter",
      arabic: "IBM Plex Sans Arabic",
      mono: "JetBrains Mono",
    },
    geometry: {
      radius: "24px (organic fluid arcs)",
      border: "1px solid rgba(255, 77, 45, 0.3)",
    },
    motion: {
      easing: "cubic-bezier(0.34, 1.2, 0.64, 1)",
      fast: "200ms",
      base: "480ms",
      slow: "950ms",
      behavior: "Fluid viscous expansion with warm corona pulse.",
    },
    markSvg: `<svg width="277" height="367" viewBox="0 0 277 367" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="emberMark" cx="50%" cy="45%" r="60%">
      <stop offset="0%" stop-color="#FFF3EC"/>
      <stop offset="45%" stop-color="#FF7849"/>
      <stop offset="100%" stop-color="#DC2626"/>
    </radialGradient>
  </defs>
  <path d="${MARK_PATH}" fill="url(#emberMark)"/>
</svg>`,
    posterSvg: `<svg width="800" height="1000" viewBox="0 0 800 1000" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="solarHorizon" cx="50%" cy="55%" r="55%">
      <stop offset="0%" stop-color="#FF4D2D" stop-opacity="0.65"/>
      <stop offset="45%" stop-color="#9A1B0C" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#0D0605" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="emberMarkP" cx="45%" cy="40%" r="65%">
      <stop offset="0%" stop-color="#FFF3EC"/>
      <stop offset="50%" stop-color="#FF4D2D"/>
      <stop offset="100%" stop-color="#7F1D1D"/>
    </radialGradient>
  </defs>
  <rect width="800" height="1000" fill="#0D0605"/>
  <rect width="800" height="1000" fill="url(#solarHorizon)"/>
  <!-- Eclipse Curve -->
  <circle cx="400" cy="240" r="340" fill="#0D0605" stroke="#FF4D2D" stroke-opacity="0.45" stroke-width="2"/>
  <!-- Top Anchor Strip -->
  <text x="56" y="64" fill="#FF4D2D" font-family="JetBrains Mono, monospace" font-size="13" letter-spacing="0.18em">MULVERSE // MV-U02 · SOLAR EMBER</text>
  <text x="744" y="64" text-anchor="end" fill="#FDBA74" font-family="IBM Plex Sans Arabic, sans-serif" font-size="14">عالم الجمر الشمسي</text>
  <!-- Mark -->
  <g transform="translate(261, 225)">
    <path d="${MARK_PATH}" fill="url(#emberMarkP)"/>
  </g>
  <!-- Typography Specimen -->
  <text x="56" y="790" fill="#FFF3EC" font-family="Syne, Inter, sans-serif" font-size="62" font-weight="700" letter-spacing="-0.02em">SOLAR EMBER</text>
  <text x="56" y="838" fill="#FDBA74" font-family="Inter, sans-serif" font-size="18">Organic plasma dynamics &amp; eclipse horizons.</text>
  <line x1="56" y1="900" x2="744" y2="900" stroke="#26120E" stroke-width="1.5"/>
  <text x="56" y="936" fill="#FF4D2D" font-family="JetBrains Mono, monospace" font-size="12" letter-spacing="0.15em">A MULVERSE UNIVERSE</text>
  <text x="744" y="936" text-anchor="end" fill="#FDBA74" font-family="JetBrains Mono, monospace" font-size="12">60% #0D0605 · 30% #26120E · 10% #FF4D2D</text>
</svg>`,
  },
  {
    dir: "03-monolith-mono",
    code: "MV-U03",
    nameEn: "Monolith Mono",
    nameAr: "عالم المونوليث الأحادي",
    archetype: "The Sage (70%) · The Creator (30%)",
    premise:
      "A stark, zero-chroma Swiss-Nordic typographic reality governed purely by ink, archival paper, and rigid architectural proportions.",
    personality: [
      "Brutalist",
      "Achromatic",
      "Editorial",
      "Disciplined",
      "Timeless",
    ],
    markTreatment:
      "Pure 1-bit wireframe outline (3px solid #000000) or solid #000000 ink on archival paper.",
    colors: {
      dom60: {
        name: "Archival Paper",
        hex: "#F4F4F0",
        rgb: "rgb(244, 244, 240)",
        hsl: "hsl(60, 17%, 95%)",
        oklch: "oklch(0.96 0.005 100)",
      },
      sup30: {
        name: "Concrete Ash",
        hex: "#D4D4CE",
        rgb: "rgb(212, 212, 206)",
        hsl: "hsl(60, 7%, 82%)",
        oklch: "oklch(0.86 0.006 100)",
      },
      acc10: {
        name: "Pure Ink",
        hex: "#000000",
        rgb: "rgb(0, 0, 0)",
        hsl: "hsl(0, 0%, 0%)",
        oklch: "oklch(0 0 0)",
      },
      fg: {
        name: "Pure Ink",
        hex: "#000000",
        rgb: "rgb(0, 0, 0)",
        hsl: "hsl(0, 0%, 0%)",
        oklch: "oklch(0 0 0)",
      },
    },
    contrast: "19.1:1 (WCAG AAA)",
    fonts: {
      displayEn: "IBM Plex Mono",
      bodyEn: "IBM Plex Mono",
      arabic: "IBM Plex Sans Arabic",
      mono: "IBM Plex Mono",
    },
    geometry: {
      radius: "0px (strict orthogonal)",
      border: "2px solid #000000",
    },
    motion: {
      easing: "steps(4, end)",
      fast: "80ms",
      base: "160ms",
      slow: "320ms",
      behavior: "Crisp mechanical step-snap with zero blur.",
    },
    markSvg: `<svg width="277" height="367" viewBox="0 0 277 367" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="${MARK_PATH}" fill="none" stroke="#000000" stroke-width="5"/>
</svg>`,
    posterSvg: `<svg width="800" height="1000" viewBox="0 0 800 1000" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="800" height="1000" fill="#F4F4F0"/>
  <!-- Swiss Grid -->
  <g stroke="#000000" stroke-width="1" stroke-opacity="0.18">
    <line x1="56" y1="0" x2="56" y2="1000"/><line x1="400" y1="0" x2="400" y2="1000"/>
    <line x1="744" y1="0" x2="744" y2="1000"/><line x1="0" y1="180" x2="800" y2="180"/>
    <line x1="0" y1="700" x2="800" y2="700"/>
  </g>
  <rect x="56" y="84" width="688" height="2" fill="#000000"/>
  <text x="56" y="64" fill="#000000" font-family="IBM Plex Mono, monospace" font-size="13" font-weight="600" letter-spacing="0.15em">MULVERSE // MV-U03 · MONOLITH MONO</text>
  <text x="744" y="64" text-anchor="end" fill="#000000" font-family="IBM Plex Sans Arabic, sans-serif" font-size="14" font-weight="600">عالم المونوليث الأحادي</text>
  <!-- Mark Wireframe -->
  <g transform="translate(261, 225)">
    <path d="${MARK_PATH}" fill="none" stroke="#000000" stroke-width="5"/>
  </g>
  <!-- Typography Specimen -->
  <text x="56" y="782" fill="#000000" font-family="IBM Plex Mono, monospace" font-size="52" font-weight="700" letter-spacing="-0.03em">MONOLITH_03</text>
  <text x="56" y="832" fill="#404040" font-family="IBM Plex Mono, monospace" font-size="16">ZERO CHROMA. PURE FORM &amp; TYPOGRAPHIC STRUCTURE.</text>
  <rect x="56" y="900" width="688" height="2" fill="#000000"/>
  <text x="56" y="936" fill="#000000" font-family="IBM Plex Mono, monospace" font-size="12" font-weight="600" letter-spacing="0.15em">A MULVERSE UNIVERSE</text>
  <text x="744" y="936" text-anchor="end" fill="#000000" font-family="IBM Plex Mono, monospace" font-size="12">60% #F4F4F0 · 30% #D4D4CE · 10% #000000</text>
</svg>`,
  },
  {
    dir: "04-chroma-toon",
    code: "MV-U04",
    nameEn: "Chroma Toon",
    nameAr: "عالم الكرتون اللوني",
    archetype: "The Creator (65%) · The Magician (35%)",
    premise:
      "A hyper-expressive cel-shaded cartoon dimension with bold 3px ink outlines, hard offset shadows, and electric pop-art pigments.",
    personality: [
      "Playful",
      "Cel-Shaded",
      "Kinetic",
      "Pop-Art",
      "Unapologetic",
    ],
    markTreatment:
      "Electric Magenta (#FF2E93) fill with bold 6px #18181B ink outline and hard +14px/+14px offset shadow.",
    colors: {
      dom60: {
        name: "Comic Cream",
        hex: "#FFFBEB",
        rgb: "rgb(255, 251, 235)",
        hsl: "hsl(48, 100%, 96%)",
        oklch: "oklch(0.98 0.02 95)",
      },
      sup30: {
        name: "Acid Lime",
        hex: "#BEF264",
        rgb: "rgb(190, 242, 100)",
        hsl: "hsl(82, 85%, 67%)",
        oklch: "oklch(0.89 0.18 128)",
      },
      acc10: {
        name: "Electric Magenta",
        hex: "#FF2E93",
        rgb: "rgb(255, 46, 147)",
        hsl: "hsl(331, 100%, 59%)",
        oklch: "oklch(0.65 0.26 355)",
      },
      fg: {
        name: "Toon Ink",
        hex: "#18181B",
        rgb: "rgb(24, 24, 27)",
        hsl: "hsl(240, 6%, 10%)",
        oklch: "oklch(0.21 0.006 285)",
      },
    },
    contrast: "16.9:1 (WCAG AAA)",
    fonts: {
      displayEn: "Fredoka",
      bodyEn: "Plus Jakarta Sans",
      arabic: "Cairo",
      mono: "JetBrains Mono",
    },
    geometry: {
      radius: "20px / 999px pill",
      border: "3px solid #18181B + 6px 6px 0 #18181B",
    },
    motion: {
      easing: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      fast: "140ms",
      base: "280ms",
      slow: "520ms",
      behavior: "Elastic cartoon squash-and-stretch overshoot.",
    },
    markSvg: `<svg width="295" height="385" viewBox="0 0 295 385" fill="none" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(14, 14)">
    <path d="${MARK_PATH}" fill="#18181B"/>
  </g>
  <g transform="translate(4, 4)">
    <path d="${MARK_PATH}" fill="#FF2E93" stroke="#18181B" stroke-width="6" stroke-linejoin="round"/>
  </g>
</svg>`,
    posterSvg: `<svg width="800" height="1000" viewBox="0 0 800 1000" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="800" height="1000" fill="#FFFBEB"/>
  <!-- Pop-art halftone/pill backdrop -->
  <rect x="48" y="120" width="704" height="560" rx="32" fill="#BEF264" stroke="#18181B" stroke-width="4"/>
  <rect x="56" y="128" width="704" height="560" rx="32" fill="none" stroke="#18181B" stroke-width="4" opacity="0.15"/>
  <!-- Top Anchor Strip -->
  <rect x="48" y="40" width="440" height="44" rx="22" fill="#18181B"/>
  <text x="268" y="67" text-anchor="middle" fill="#FFFBEB" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700" letter-spacing="0.12em">MULVERSE // MV-U04 · CHROMA TOON</text>
  <text x="748" y="68" text-anchor="end" fill="#18181B" font-family="Cairo, sans-serif" font-size="16" font-weight="700">عالم الكرتون اللوني</text>
  <!-- Cel-shaded Mark with hard offset shadow -->
  <g transform="translate(275, 232)">
    <path d="${MARK_PATH}" fill="#18181B"/>
  </g>
  <g transform="translate(261, 218)">
    <path d="${MARK_PATH}" fill="#FF2E93" stroke="#18181B" stroke-width="6" stroke-linejoin="round"/>
  </g>
  <!-- Typography Specimen -->
  <text x="48" y="782" fill="#18181B" font-family="Fredoka, Plus Jakarta Sans, sans-serif" font-size="64" font-weight="700">CHROMA TOON!</text>
  <text x="48" y="832" fill="#18181B" font-family="Plus Jakarta Sans, sans-serif" font-size="19" font-weight="600">Bold ink outlines, cel-shaded geometry &amp; elastic physics.</text>
  <rect x="48" y="896" width="240" height="46" rx="23" fill="#FF2E93" stroke="#18181B" stroke-width="3"/>
  <text x="168" y="924" text-anchor="middle" fill="#FFFBEB" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">A MULVERSE UNIVERSE</text>
  <text x="752" y="924" text-anchor="end" fill="#18181B" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">60% #FFFBEB · 30% #BEF264 · 10% #FF2E93</text>
</svg>`,
  },
];

for (const u of UNIVERSES) {
  const base = path.join(ROOT, "universes", u.dir);
  fs.mkdirSync(path.join(base, "assets/svg"), { recursive: true });
  fs.mkdirSync(path.join(base, "assets/png"), { recursive: true });

  // 1. Identity Markdown
  const md = `# ${u.code} · ${u.nameEn} (${u.nameAr})
**Archetype:** ${u.archetype}

## 1. Concept & World Laws
- **Premise:** ${u.premise}
- **Personality:** ${u.personality.map((p) => "`" + p + "`").join(" · ")}

## 2. Anchor Protocol Compliance
- **Mark Treatment:** ${u.markTreatment}
- **Signature Lockup:** \`MULVERSE // ${u.code} · ${u.nameEn.toUpperCase()}\` / \`مالفيرس // ${u.code} · ${u.nameAr}\`

## 3. Color System (60-30-10)
| Role | Name | HEX | RGB | HSL | OKLCH |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **60% Dominant** | ${u.colors.dom60.name} | \`${u.colors.dom60.hex}\` | \`${u.colors.dom60.rgb}\` | \`${u.colors.dom60.hsl}\` | \`${u.colors.dom60.oklch}\` |
| **30% Supporting** | ${u.colors.sup30.name} | \`${u.colors.sup30.hex}\` | \`${u.colors.sup30.rgb}\` | \`${u.colors.sup30.hsl}\` | \`${u.colors.sup30.oklch}\` |
| **10% Focal Signal** | ${u.colors.acc10.name} | \`${u.colors.acc10.hex}\` | \`${u.colors.acc10.rgb}\` | \`${u.colors.acc10.hsl}\` | \`${u.colors.acc10.oklch}\` |
| **Primary Ink** | ${u.colors.fg.name} | \`${u.colors.fg.hex}\` | \`${u.colors.fg.rgb}\` | \`${u.colors.fg.hsl}\` | \`${u.colors.fg.oklch}\` |

- **Primary Contrast:** ${u.contrast}

## 4. Bilingual Typography
- **Display (EN):** ${u.fonts.displayEn}
- **Body / UI (EN):** ${u.fonts.bodyEn}
- **Arabic (AR):** ${u.fonts.arabic}
- **Metadata / Mono:** ${u.fonts.mono}

## 5. Geometry & Motion
- **Corner Radii:** ${u.geometry.radius}
- **Borders:** ${u.geometry.border}
- **Motion Easing:** \`${u.motion.easing}\` (${u.motion.fast} / ${u.motion.base} / ${u.motion.slow})
- **Behavior:** ${u.motion.behavior}
`;
  fs.writeFileSync(path.join(base, "universe-identity.md"), md, "utf8");

  // 2. Tokens JSON & CSS
  const tokens = {
    universe: { code: u.code, nameEn: u.nameEn, nameAr: u.nameAr },
    color: u.colors,
    typography: u.fonts,
    geometry: u.geometry,
    motion: u.motion,
  };
  fs.writeFileSync(
    path.join(base, "universe.tokens.json"),
    JSON.stringify(tokens, null, 2),
    "utf8",
  );

  const css = `/* ${u.code} · ${u.nameEn} Theme Tokens */
[data-universe="${u.dir}"] {
  --u-bg: ${u.colors.dom60.hex};
  --u-surface: ${u.colors.sup30.hex};
  --u-accent: ${u.colors.acc10.hex};
  --u-fg: ${u.colors.fg.hex};
  --u-font-display: '${u.fonts.displayEn}', sans-serif;
  --u-font-body: '${u.fonts.bodyEn}', sans-serif;
  --u-font-ar: '${u.fonts.arabic}', sans-serif;
  --u-ease: ${u.motion.easing};
  --u-duration-base: ${u.motion.base};
}
`;
  fs.writeFileSync(path.join(base, "universe.css"), css, "utf8");

  // 3. SVGs & PNGs
  const markPath = path.join(base, "assets/svg/mark.svg");
  const posterPath = path.join(base, "assets/svg/poster.svg");
  fs.writeFileSync(markPath, u.markSvg, "utf8");
  fs.writeFileSync(posterPath, u.posterSvg, "utf8");

  await svgToPng(markPath, path.join(base, "assets/png/mark.png"), 1024);
  await svgToPng(posterPath, path.join(base, "assets/png/poster.png"), 1600);
}

console.log("4 Universe Identity Kits generated successfully.");
