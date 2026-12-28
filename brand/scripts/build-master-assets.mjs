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
const pathMatch = origSvg.match(/<path d="([^"]+)"/);
if (!pathMatch) throw new Error("Could not extract original logo path");
const MARK_PATH = pathMatch[1];

function writeSvg(relPath, content) {
  const full = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content.trim() + "\n", "utf8");
  return full;
}

async function svgToPng(svgPath, pngPath, width, flattenBg = null) {
  fs.mkdirSync(path.dirname(pngPath), { recursive: true });
  let pipeline = sharp(Buffer.from(fs.readFileSync(svgPath, "utf8")), {
    density: 300,
  }).resize({ width });
  if (flattenBg) pipeline = pipeline.flatten({ background: flattenBg });
  await pipeline.png().toFile(pngPath);
}

// 1. Master Mark Variants (Exact 277x367 path)
const markVariants = [
  { name: "mulverse-mark-white", fill: "#FFFFFF", bg: null },
  { name: "mulverse-mark-black", fill: "#050507", bg: null },
  { name: "mulverse-mark-cobalt", fill: "#3857FF", bg: null },
];

for (const v of markVariants) {
  const svg = `<svg width="277" height="367" viewBox="0 0 277 367" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="${MARK_PATH}" fill="${v.fill}"/>
</svg>`;
  const svgPath = writeSvg(`master/logos/svg/${v.name}.svg`, svg);
  await svgToPng(
    svgPath,
    path.join(ROOT, `master/logos/png/${v.name}.png`),
    1024,
  );
}

// 2. Horizontal Lockup (Dark & Light)
const lockupHoriz = (
  fg,
  bg,
  sub,
) => `<svg width="960" height="240" viewBox="0 0 960 240" fill="none" xmlns="http://www.w3.org/2000/svg">
  ${bg ? `<rect width="960" height="240" fill="${bg}"/>` : ""}
  <g transform="translate(72, 46) scale(0.403)">
    <path d="${MARK_PATH}" fill="${fg}"/>
  </g>
  <text x="232" y="138" fill="${fg}" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="68" font-weight="600" letter-spacing="0.18em">MULVERSE</text>
  <text x="235" y="174" fill="${sub}" font-family="JetBrains Mono, monospace" font-size="14" font-weight="500" letter-spacing="0.22em">INFINITE SOLUTIONS. ONE UNIVERSE.</text>
</svg>`;

const hDark = writeSvg(
  "master/logos/svg/mulverse-lockup-horizontal-dark.svg",
  lockupHoriz("#FFFFFF", "#050507", "#8C909C"),
);
const hLight = writeSvg(
  "master/logos/svg/mulverse-lockup-horizontal-light.svg",
  lockupHoriz("#050507", "#FAFAFA", "#525663"),
);
await svgToPng(
  hDark,
  path.join(ROOT, "master/logos/png/mulverse-lockup-horizontal-dark.png"),
  1920,
);
await svgToPng(
  hLight,
  path.join(ROOT, "master/logos/png/mulverse-lockup-horizontal-light.png"),
  1920,
);

// 3. Stacked Lockup
const lockupStacked = `<svg width="600" height="600" viewBox="0 0 600 600" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="600" height="600" fill="#050507"/>
  <g transform="translate(206, 108) scale(0.68)">
    <path d="${MARK_PATH}" fill="#FFFFFF"/>
  </g>
  <text x="300" y="438" text-anchor="middle" fill="#FFFFFF" font-family="Inter, -apple-system, sans-serif" font-size="44" font-weight="600" letter-spacing="0.22em">MULVERSE</text>
  <text x="300" y="476" text-anchor="middle" fill="#8C909C" font-family="IBM Plex Sans Arabic, sans-serif" font-size="22" font-weight="500">مالفيرس للتقنية والابتكار</text>
</svg>`;
const stackedSvg = writeSvg(
  "master/logos/svg/mulverse-lockup-stacked-dark.svg",
  lockupStacked,
);
await svgToPng(
  stackedSvg,
  path.join(ROOT, "master/logos/png/mulverse-lockup-stacked-dark.png"),
  1200,
);

// 4. Bilingual Lockup
const lockupBilingual = `<svg width="1080" height="280" viewBox="0 0 1080 280" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="1080" height="280" fill="#050507"/>
  <line x1="0" y1="40" x2="1080" y2="40" stroke="#23252D" stroke-width="1"/>
  <line x1="0" y1="240" x2="1080" y2="240" stroke="#23252D" stroke-width="1"/>
  <g transform="translate(76, 66) scale(0.403)">
    <path d="${MARK_PATH}" fill="#FFFFFF"/>
  </g>
  <text x="236" y="138" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="58" font-weight="600" letter-spacing="0.18em">MULVERSE</text>
  <text x="238" y="188" fill="#8C909C" font-family="IBM Plex Sans Arabic, sans-serif" font-size="28" font-weight="500">مالفيرس للتقنية والابتكار</text>
  <rect x="920" y="108" width="92" height="28" fill="#111216" stroke="#23252D"/>
  <text x="966" y="127" text-anchor="middle" fill="#3857FF" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600">MASTER</text>
</svg>`;
const biSvg = writeSvg(
  "master/logos/svg/mulverse-lockup-bilingual-dark.svg",
  lockupBilingual,
);
await svgToPng(
  biSvg,
  path.join(ROOT, "master/logos/png/mulverse-lockup-bilingual-dark.png"),
  2160,
);

// 5. Clearspace & Construction Spec
const clearspaceSvg = `<svg width="800" height="560" viewBox="0 0 800 560" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="800" height="560" fill="#050507"/>
  <!-- Architectural grid -->
  <g stroke="#181A20" stroke-width="1">
    <line x1="160" y1="0" x2="160" y2="560"/>
    <line x1="640" y1="0" x2="640" y2="560"/>
    <line x1="0" y1="90" x2="800" y2="90"/>
    <line x1="0" y1="470" x2="800" y2="470"/>
  </g>
  <!-- Clearspace bounding box (0.25H margin around 200x265 mark) -->
  <rect x="234" y="82" width="332" height="396" stroke="#3857FF" stroke-width="1" stroke-dasharray="4 4"/>
  <rect x="300" y="148" width="200" height="265" stroke="#23252D" stroke-width="1"/>
  <!-- Mark -->
  <g transform="translate(300, 148) scale(0.722)">
    <path d="${MARK_PATH}" fill="#FFFFFF"/>
  </g>
  <!-- Dimension callouts -->
  <line x1="234" y1="148" x2="300" y2="148" stroke="#FF4D2D" stroke-width="1.5"/>
  <text x="267" y="140" text-anchor="middle" fill="#FF4D2D" font-family="JetBrains Mono, monospace" font-size="11">0.25H</text>
  <line x1="500" y1="148" x2="566" y2="148" stroke="#FF4D2D" stroke-width="1.5"/>
  <text x="533" y="140" text-anchor="middle" fill="#FF4D2D" font-family="JetBrains Mono, monospace" font-size="11">0.25H</text>
  <text x="400" y="518" text-anchor="middle" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="12" letter-spacing="0.1em">INVARIANT SILHOUETTE: 277×367 · CLEAR SPACE: 0.25H · MIN DIGITAL: 20PX</text>
</svg>`;
const csPath = writeSvg(
  "master/logos/svg/mulverse-clearspace-spec.svg",
  clearspaceSvg,
);
await svgToPng(
  csPath,
  path.join(ROOT, "master/logos/png/mulverse-clearspace-spec.png"),
  1600,
);

// 6. Master Color System Board
const colorBoardSvg = `<svg width="1200" height="720" viewBox="0 0 1200 720" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="720" fill="#050507"/>
  <text x="64" y="72" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="28" font-weight="600" letter-spacing="0.08em">MULVERSE // MASTER COLOR SYSTEM (60-30-10)</text>
  <text x="64" y="100" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="13">HEX · OKLCH · ACCESSIBILITY VERIFIED</text>
  <line x1="64" y1="124" x2="1136" y2="124" stroke="#23252D" stroke-width="1"/>

  <!-- 60% -->
  <text x="64" y="164" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="12">60% PRIMARY SPACE</text>
  <rect x="64" y="180" width="250" height="140" fill="#050507" stroke="#23252D"/>
  <text x="80" y="280" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="16" font-weight="600">Void Black</text>
  <text x="80" y="302" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="9">#050507 · oklch(0.11633 0.00616 285.40299)</text>

  <rect x="334" y="180" width="250" height="140" fill="#FAFAFA"/>
  <text x="350" y="280" fill="#050507" font-family="Inter, sans-serif" font-size="16" font-weight="600">Nordic Paper</text>
  <text x="350" y="302" fill="#525663" font-family="JetBrains Mono, monospace" font-size="9">#FAFAFA · oklch(0.9851 0 0)</text>

  <!-- 30% -->
  <text x="64" y="368" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="12">30% SUPPORTING STRUCTURE</text>
  <rect x="64" y="384" width="250" height="120" fill="#111216" stroke="#23252D"/>
  <text x="80" y="468" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="15" font-weight="600">Obsidian Slate</text>
  <text x="80" y="488" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="9">#111216 · oklch(0.18292 0.00832 274.43043)</text>

  <rect x="334" y="384" width="250" height="120" fill="#23252D"/>
  <text x="350" y="468" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="15" font-weight="600">Graphite Grid</text>
  <text x="350" y="488" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="9">#23252D · oklch(0.26587 0.01518 274.25919)</text>

  <rect x="604" y="384" width="250" height="120" fill="#8C909C"/>
  <text x="620" y="468" fill="#050507" font-family="Inter, sans-serif" font-size="15" font-weight="600">Mist Ash</text>
  <text x="620" y="488" fill="#111216" font-family="JetBrains Mono, monospace" font-size="9">#8C909C · oklch(0.65395 0.01837 271.12794)</text>

  <rect x="874" y="384" width="262" height="120" fill="#E6E8EC"/>
  <text x="890" y="468" fill="#050507" font-family="Inter, sans-serif" font-size="15" font-weight="600">Frost Stone</text>
  <text x="890" y="488" fill="#525663" font-family="JetBrains Mono, monospace" font-size="9">#E6E8EC · oklch(0.93061 0.00581 264.53141)</text>

  <!-- 10% -->
  <text x="64" y="552" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="12">10% FOCAL SIGNALS</text>
  <rect x="64" y="568" width="340" height="104" fill="#3857FF"/>
  <text x="80" y="636" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="16" font-weight="600">Singularity Cobalt</text>
  <text x="80" y="656" fill="#E6E8EC" font-family="JetBrains Mono, monospace" font-size="9">#3857FF · oklch(0.54857 0.24908 268.16659)</text>

  <rect x="424" y="568" width="340" height="104" fill="#FF4D2D"/>
  <text x="440" y="636" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="16" font-weight="600">Horizon Ember</text>
  <text x="440" y="656" fill="#FFE5E0" font-family="JetBrains Mono, monospace" font-size="9">#FF4D2D · oklch(0.66954 0.21917 32.48138)</text>

  <rect x="784" y="568" width="352" height="104" fill="#A855F7"/>
  <text x="800" y="636" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="16" font-weight="600">Nebula Violet</text>
  <text x="800" y="656" fill="#F3E8FF" font-family="JetBrains Mono, monospace" font-size="9">#A855F7 · oklch(0.62685 0.23254 303.90043)</text>
</svg>`;
const cbSvg = writeSvg(
  "master/colors/mulverse-color-palette.svg",
  colorBoardSvg,
);
await svgToPng(
  cbSvg,
  path.join(ROOT, "master/colors/mulverse-color-palette.png"),
  2400,
);

// 7. Iconography System SVG
const iconsSvg = `<svg width="960" height="300" viewBox="0 0 960 300" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="960" height="300" fill="#050507"/>
  <text x="48" y="48" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="18" font-weight="600" letter-spacing="0.08em">MASTER ICONOGRAPHY · 24×24 GRID · 1.5PX STROKE · MITER CAPS</text>
  <g transform="translate(48, 96)">
    <!-- 6 architectural icons -->
    <g transform="translate(0,0)">
      <rect width="120" height="120" fill="#111216" stroke="#23252D"/>
      <g transform="translate(36, 36) scale(2)" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="square" fill="none">
        <rect x="3" y="3" width="18" height="18"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>
      </g>
      <text x="60" y="148" text-anchor="middle" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="11">GRID</text>
    </g>
    <g transform="translate(148,0)">
      <rect width="120" height="120" fill="#111216" stroke="#23252D"/>
      <g transform="translate(36, 36) scale(2)" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="square" fill="none">
        <polygon points="12 2 22 12 12 22 2 12"/><circle cx="12" cy="12" r="3"/>
      </g>
      <text x="60" y="148" text-anchor="middle" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="11">PORTAL</text>
    </g>
    <g transform="translate(296,0)">
      <rect width="120" height="120" fill="#111216" stroke="#23252D"/>
      <g transform="translate(36, 36) scale(2)" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="square" fill="none">
        <path d="M12 2L4 6v6c0 5.5 3.4 10.3 8 12 4.6-1.7 8-6.5 8-12V6l-8-4z"/>
      </g>
      <text x="60" y="148" text-anchor="middle" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="11">SHIELD</text>
    </g>
    <g transform="translate(444,0)">
      <rect width="120" height="120" fill="#111216" stroke="#23252D"/>
      <g transform="translate(36, 36) scale(2)" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="square" fill="none">
        <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
      </g>
      <text x="60" y="148" text-anchor="middle" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="11">TERMINAL</text>
    </g>
    <g transform="translate(592,0)">
      <rect width="120" height="120" fill="#111216" stroke="#23252D"/>
      <g transform="translate(36, 36) scale(2)" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="square" fill="none">
        <polygon points="12 2 22 7 12 12 2 7"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/>
      </g>
      <text x="60" y="148" text-anchor="middle" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="11">LAYERS</text>
    </g>
    <g transform="translate(740,0)">
      <rect width="120" height="120" fill="#111216" stroke="#23252D"/>
      <g transform="translate(36, 36) scale(2)" stroke="#3857FF" stroke-width="1.5" stroke-linecap="square" fill="none">
        <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
      </g>
      <text x="60" y="148" text-anchor="middle" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="11">VECTOR</text>
    </g>
  </g>
</svg>`;
const icSvg = writeSvg(
  "master/visual-elements/svg/mulverse-iconography-grid.svg",
  iconsSvg,
);
await svgToPng(
  icSvg,
  path.join(ROOT, "master/visual-elements/png/mulverse-iconography-grid.png"),
  1920,
);

console.log("Master assets generated successfully.");
