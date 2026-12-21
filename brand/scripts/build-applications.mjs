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

async function renderApp(name, svgContent, width) {
  const svgPath = path.join(ROOT, `master/applications/svg/${name}.svg`);
  const pngPath = path.join(ROOT, `master/applications/png/${name}.png`);
  fs.mkdirSync(path.dirname(svgPath), { recursive: true });
  fs.mkdirSync(path.dirname(pngPath), { recursive: true });
  fs.writeFileSync(svgPath, svgContent.trim() + "\n", "utf8");
  await sharp(Buffer.from(svgContent), { density: 200 })
    .resize({ width })
    .png()
    .toFile(pngPath);
}

// 1. Website Hero Mockup (1440x900)
const webHero = `<svg width="1440" height="900" viewBox="0 0 1440 900" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="heroHorizon" cx="68%" cy="54%" r="48%">
      <stop offset="0%" stop-color="#3857FF" stop-opacity="0.45"/>
      <stop offset="45%" stop-color="#A855F7" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#050507" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="emberRim" cx="68%" cy="62%" r="36%">
      <stop offset="0%" stop-color="#FF4D2D" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#050507" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1440" height="900" fill="#050507"/>
  <rect width="1440" height="900" fill="url(#heroHorizon)"/>
  <rect width="1440" height="900" fill="url(#emberRim)"/>
  <!-- Vertical aerospace telemetry hairlines -->
  <g stroke="#23252D" stroke-width="1">
    <line x1="80" y1="0" x2="80" y2="900"/><line x1="360" y1="0" x2="360" y2="900"/>
    <line x1="720" y1="0" x2="720" y2="900"/><line x1="1080" y1="0" x2="1080" y2="900"/>
    <line x1="1360" y1="0" x2="1360" y2="900"/><line x1="0" y1="88" x2="1440" y2="88"/>
    <line x1="0" y1="780" x2="1440" y2="780"/>
  </g>
  <!-- Navbar -->
  <g transform="translate(80, 26) scale(0.098)">
    <path d="${MARK_PATH}" fill="#FFFFFF"/>
  </g>
  <text x="120" y="50" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="16" font-weight="600" letter-spacing="0.18em">MULVERSE</text>
  <text x="580" y="50" fill="#8C909C" font-family="Inter, sans-serif" font-size="13">CAPABILITIES</text>
  <text x="720" y="50" fill="#8C909C" font-family="Inter, sans-serif" font-size="13">UNIVERSES</text>
  <text x="860" y="50" fill="#8C909C" font-family="Inter, sans-serif" font-size="13">RESEARCH</text>
  <text x="1080" y="50" fill="#8C909C" font-family="IBM Plex Sans Arabic, sans-serif" font-size="14">العربية</text>
  <rect x="1220" y="26" width="140" height="36" fill="#3857FF"/>
  <text x="1290" y="49" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600">ENTER PORTAL</text>

  <!-- Hero Content -->
  <text x="80" y="240" fill="#3857FF" font-family="JetBrains Mono, monospace" font-size="13" letter-spacing="0.2em">00 // INTEGRATED INNOVATION</text>
  <text x="80" y="325" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="76" font-weight="600" letter-spacing="-0.03em">Infinite solutions.</text>
  <text x="80" y="410" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="76" font-weight="600" letter-spacing="-0.03em">One universe.</text>
  <text x="80" y="476" fill="#8C909C" font-family="Inter, sans-serif" font-size="20">Building what moves humanity forward — across AI, engineering,</text>
  <text x="80" y="506" fill="#8C909C" font-family="Inter, sans-serif" font-size="20">cybersecurity, and autonomous creative worlds.</text>
  <rect x="80" y="556" width="210" height="48" fill="#FFFFFF"/>
  <text x="185" y="585" text-anchor="middle" fill="#050507" font-family="JetBrains Mono, monospace" font-size="13" font-weight="600">EXPLORE UNIVERSES</text>
  <rect x="306" y="556" width="190" height="48" fill="none" stroke="#23252D" stroke-width="1.5"/>
  <text x="401" y="585" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono, monospace" font-size="13">CAPABILITIES →</text>

  <!-- Hero Mark Focal -->
  <g transform="translate(960, 220) scale(1.15)">
    <path d="${MARK_PATH}" fill="#FFFFFF" fill-opacity="0.95"/>
  </g>

  <!-- Footer Telemetry Strip -->
  <text x="80" y="838" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="12">MENA → GLOBAL · B2B / ENTERPRISE / GOV</text>
  <text x="1360" y="838" text-anchor="end" fill="#8C909C" font-family="IBM Plex Sans Arabic, sans-serif" font-size="14">مالفيرس للتقنية والابتكار</text>
</svg>`;
await renderApp("mulverse-app-web-hero", webHero, 1440);

// 2. Social / OG Card (1200x630)
const socialCard = `<svg width="1200" height="630" viewBox="0 0 1200 630" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="ogGlow" cx="80%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#3857FF" stop-opacity="0.4"/>
      <stop offset="55%" stop-color="#FF4D2D" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#050507" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="#050507"/>
  <rect width="1200" height="630" fill="url(#ogGlow)"/>
  <line x1="72" y1="72" x2="1128" y2="72" stroke="#23252D"/>
  <line x1="72" y1="558" x2="1128" y2="558" stroke="#23252D"/>
  <text x="72" y="120" fill="#3857FF" font-family="JetBrains Mono, monospace" font-size="14" letter-spacing="0.2em">MULVERSE // BRAND IDENTITY</text>
  <text x="72" y="290" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="64" font-weight="600" letter-spacing="-0.03em">Beyond Disciplines.</text>
  <text x="72" y="366" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="64" font-weight="600" letter-spacing="-0.03em">Beyond Boundaries.</text>
  <text x="72" y="430" fill="#8C909C" font-family="IBM Plex Sans Arabic, sans-serif" font-size="24">مالفيرس للتقنية والابتكار · إمكانات بلا حدود</text>
  <text x="72" y="528" fill="#8C909C" font-family="JetBrains Mono, monospace" font-size="13">MULVERSE.COM</text>
  <g transform="translate(860, 145) scale(0.92)">
    <path d="${MARK_PATH}" fill="#FFFFFF"/>
  </g>
</svg>`;
await renderApp("mulverse-app-social-card", socialCard, 1200);

// 3. Business Card Front & Back (1050x600)
const bizCard = `<svg width="1050" height="600" viewBox="0 0 1050 600" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="1050" height="600" fill="#111216"/>
  <!-- Front Card (Dark) -->
  <rect x="48" y="96" width="450" height="270" fill="#050507" stroke="#23252D"/>
  <g transform="translate(84, 134) scale(0.22)">
    <path d="${MARK_PATH}" fill="#FFFFFF"/>
  </g>
  <text x="84" y="324" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="16" font-weight="600" letter-spacing="0.18em">MULVERSE</text>
  <text x="462" y="324" text-anchor="end" fill="#8C909C" font-family="IBM Plex Sans Arabic, sans-serif" font-size="14">مالفيرس</text>

  <!-- Back Card (Light Nordic Paper) -->
  <rect x="552" y="234" width="450" height="270" fill="#FAFAFA"/>
  <text x="588" y="284" fill="#050507" font-family="Inter, sans-serif" font-size="18" font-weight="600">MULVERSE Technology &amp; Innovation</text>
  <text x="588" y="310" fill="#525663" font-family="IBM Plex Sans Arabic, sans-serif" font-size="14">مالفيرس للتقنية والابتكار</text>
  <line x1="588" y1="336" x2="966" y2="336" stroke="#E6E8EC"/>
  <text x="588" y="424" fill="#050507" font-family="JetBrains Mono, monospace" font-size="12">hello@mulverse.com</text>
  <text x="588" y="446" fill="#525663" font-family="JetBrains Mono, monospace" font-size="12">https://mulverse.com</text>
  <rect x="588" y="464" width="24" height="4" fill="#3857FF"/>
</svg>`;
await renderApp("mulverse-app-business-card", bizCard, 1500);

console.log("Application mockups generated.");
