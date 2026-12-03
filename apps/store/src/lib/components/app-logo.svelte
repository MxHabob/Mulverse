<script lang="ts" module>
import { getLogo } from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import type { StoreLocale } from "#lib/i18n.js";

const bakedWhitePlateSlugs = new Set<string>();

const monochromeDarkSlugs = new Set([
  "apple",
  "apple-tv",
  "api-gpt",
  "autodesk",
  "capcut",
  "chatgpt",
  "chatgpt-plus",
  "codex-astra-api",
  "cursor",
  "elevenlabs",
  "genspark",
  "grok",
  "manus",
  "notion",
  "openai",
  "openart",
  "railway",
  "runway",
  "wispr-flow",
]);

const denseSquareSlugs = new Set([
  "adobe",
  "microsoft-365",
  "windows",
  "xingtu",
]);

const lightColorOverrides: Record<string, string> = {
  chatgpt: "#111216",
  "chatgpt-plus": "#111216",
  "api-gpt": "#111216",
  "codex-astra-api": "#111216",
  higgsfield: "#65A30D",
  apple: "#111216",
  autodesk: "#111216",
  capcut: "#111216",
  cursor: "#111216",
  elevenlabs: "#111216",
  genspark: "#111216",
  grok: "#111216",
  manus: "#111216",
  notion: "#111216",
  openai: "#111216",
  openart: "#111216",
  railway: "#111216",
  runway: "#111216",
  "wispr-flow": "#111216",
};

const darkColorOverrides: Record<string, string> = {
  chatgpt: "#F5F7FC",
  "chatgpt-plus": "#F5F7FC",
  "api-gpt": "#F5F7FC",
  "codex-astra-api": "#F5F7FC",
  higgsfield: "#C4F600",
  apple: "#F5F7FC",
  autodesk: "#F5F7FC",
  capcut: "#F5F7FC",
  cursor: "#F5F7FC",
  elevenlabs: "#F5F7FC",
  genspark: "#F5F7FC",
  grok: "#F5F7FC",
  manus: "#F5F7FC",
  notion: "#F5F7FC",
  openai: "#F5F7FC",
  openart: "#F5F7FC",
  railway: "#F5F7FC",
  runway: "#F5F7FC",
  "wispr-flow": "#F5F7FC",
};

type LogoMotionKind =
  | "blossom"
  | "twinkle"
  | "beat"
  | "flip"
  | "pop"
  | "wiggle"
  | "glide"
  | "snap"
  | "shield";

const motionBySlug: Record<string, LogoMotionKind> = {
  // Blossom rotation (OpenAI / Claude / Perplexity / Qwen / Kling / OpenArt)
  chatgpt: "blossom",
  "chatgpt-plus": "blossom",
  "api-gpt": "blossom",
  "codex-astra-api": "blossom",
  claude: "blossom",
  perplexity: "blossom",
  "qwen-api": "blossom",
  kling: "blossom",
  openart: "blossom",
  // Star twinkle & bloom
  gemini: "twinkle",
  grok: "twinkle",
  genspark: "twinkle",
  veo3: "twinkle",
  dreamina: "twinkle",
  kimi: "twinkle",
  // Audio / voice wave beat
  spotify: "beat",
  suno: "beat",
  elevenlabs: "beat",
  minimax: "beat",
  "wispr-flow": "beat",
  "muse-ai": "beat",
  // Signature 3D card peek / flip (Quizlet, Notion, Scribd, Gamma, Figma)
  quizlet: "flip",
  notion: "flip",
  scribd: "flip",
  gamma: "flip",
  figma: "flip",
  // Media pop & playful tilt
  youtube: "pop",
  netflix: "pop",
  crunchyroll: "pop",
  tiktok: "pop",
  capcut: "pop",
  runway: "pop",
  heygen: "pop",
  higgsfield: "pop",
  meitu: "pop",
  wink: "pop",
  // Cheerful wiggle-hop
  duolingo: "wiggle",
  discord: "wiggle",
  lovable: "wiggle",
  canva: "wiggle",
  freepik: "wiggle",
  adobe: "wiggle",
  facebook: "wiggle",
  xingtu: "wiggle",
  // Smooth aerodynamic glide
  telegram: "glide",
  gmail: "glide",
  outlook: "glide",
  icloud: "glide",
  zoom: "glide",
  linkedin: "glide",
  // Crisp technical snap
  cursor: "snap",
  replit: "snap",
  railway: "snap",
  n8n: "snap",
  manus: "snap",
  "deepseek-api": "snap",
  autodesk: "snap",
  windows: "snap",
  "microsoft-365": "snap",
  apple: "snap",
  // Protective calm shield breath
  nordvpn: "shield",
  expressvpn: "shield",
  surfshark: "shield",
  proton: "shield",
  "hma-vpn": "shield",
  "gpm-login": "shield",
};

const preparedUriCache = new Map<string, string>();
const scaleCache = new Map<string, number>();

function hashDelayMs(slug: string): number {
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) % 3600;
  }
  return hash;
}

function isBlackish(value: string): boolean {
  return /^(?:black|#000|#000000|#010101|#111216|#1a222d|#24292f|#412991)$/i.test(
    value.trim(),
  );
}

function getOpticalScale(slug: string, svg: string): number {
  const cached = scaleCache.get(slug);
  if (cached !== undefined) return cached;

  let scale = 68;
  const vbMatch = svg.match(/viewBox=["']([^"']+)["']/i);
  if (vbMatch) {
    const parts = vbMatch[1]
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      const aspect = parts[2] / parts[3];
      if (aspect >= 2.2) {
        scale = 92;
      } else if (aspect >= 1.45) {
        scale = 88;
      } else if (denseSquareSlugs.has(slug)) {
        scale = 72;
      } else {
        scale = 68;
      }
    }
  } else if (denseSquareSlugs.has(slug)) {
    scale = 72;
  }

  scaleCache.set(slug, scale);
  return scale;
}

function prepareSvgMarkup(
  svg: string,
  appSlug: string,
  brandForeground: string,
  isDark: boolean,
): string {
  // Multi-tone logos with dark primary paths that need crisp inversion in dark mode
  if (
    isDark &&
    (appSlug === "tiktok" || appSlug === "kimi" || appSlug === "wink")
  ) {
    return svg
      .replace(
        /\bfill=(["'])(#000|#000000|#010101|#111216)\1/gi,
        "fill=$1#F5F7FC$1",
      )
      .replace(
        /\bstroke=(["'])(#000|#000000|#010101|#111216)\1/gi,
        "stroke=$1#F5F7FC$1",
      );
  }

  const override = isDark
    ? darkColorOverrides[appSlug]
    : lightColorOverrides[appSlug];

  if (override) {
    let next = svg;
    const hasCustomStroke =
      /\bstroke=(["'])(?:black|#000|#000000|#111216|#84CC16)\1/i.test(next);
    if (hasCustomStroke) {
      next = next.replace(
        /\bstroke=(["'])(.*?)\1/gi,
        (attribute, quote, stroke) =>
          isBlackish(stroke) || /^#84cc16$/i.test(stroke.trim())
            ? `stroke=${quote}${override}${quote}`
            : attribute,
      );
    }

    const hasRootFill = /<svg\b[^>]*\bfill=/i.test(next);
    if (hasRootFill) {
      return next.replace(
        /\bfill=(["'])(.*?)\1/gi,
        (attribute, quote, fill) =>
          isBlackish(fill) ? `fill=${quote}${override}${quote}` : attribute,
      );
    }

    const fills = [...next.matchAll(/\bfill=(["'])(.*?)\1/gi)].map(
      (match) => match[2],
    );
    const visibleFills = fills.filter(
      (fill) =>
        fill.toLowerCase() !== "none" && !fill.toLowerCase().startsWith("url("),
    );
    if (visibleFills.length === 0) {
      return hasCustomStroke
        ? next
        : next.replace(/<svg\b/i, `<svg fill="${override}"`);
    }
    if (visibleFills.every(isBlackish)) {
      return next.replace(
        /\bfill=(["'])(.*?)\1/gi,
        (attribute, quote, fill) =>
          isBlackish(fill) ? `fill=${quote}${override}${quote}` : attribute,
      );
    }
    return next;
  }

  const fills = [...svg.matchAll(/\bfill=(["'])(.*?)\1/gi)].map(
    (match) => match[2],
  );
  const visibleFills = fills.filter(
    (fill) =>
      fill.toLowerCase() !== "none" && !fill.toLowerCase().startsWith("url("),
  );
  const fallbackColor =
    isDark && monochromeDarkSlugs.has(appSlug) ? "#F5F7FC" : brandForeground;

  if (visibleFills.length === 0 && fills.length === 0) {
    return svg.replace(/<svg\b/i, `<svg fill="${fallbackColor}"`);
  }

  if (visibleFills.length > 0 && visibleFills.every(isBlackish)) {
    return svg.replace(/\bfill=(["'])(.*?)\1/gi, (attribute, quote, fill) =>
      isBlackish(fill) ? `fill=${quote}${fallbackColor}${quote}` : attribute,
    );
  }

  return svg;
}

function getPreparedLogoUri(
  svg: string,
  appSlug: string,
  brandForeground: string,
  isDark: boolean,
): string {
  const key = `${appSlug}:${isDark ? "d" : "l"}`;
  const cached = preparedUriCache.get(key);
  if (cached) return cached;

  const markup = prepareSvgMarkup(svg, appSlug, brandForeground, isDark);
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  preparedUriCache.set(key, uri);
  return uri;
}

export function getPreparedAppLogoUri(
  app: App,
  locale: StoreLocale,
  isDark: boolean,
): string | null {
  const logo = getLogo(app.slug, locale);
  if (!logo) return null;
  return getPreparedLogoUri(logo.svg, app.slug, app.brand.foreground, isDark);
}

export function isWhitePlateApp(slug: string): boolean {
  return bakedWhitePlateSlugs.has(slug);
}
</script>

<script lang="ts">
import { getStoreIsDark } from "#lib/theme.svelte.js";

type Props = {
  app: App;
  locale: StoreLocale;
  size?: number;
  className?: string;
  decorative?: boolean;
  framed?: boolean;
  animated?: boolean;
};

let {
  app,
  locale,
  size = 48,
  className = "",
  decorative = false,
  framed = false,
  animated = true,
}: Props = $props();

const isDark = $derived(getStoreIsDark());
const logo = $derived.by(() => {
  const value = getLogo(app.slug, locale);
  if (!value) throw new Error(`Missing logo for app "${app.slug}".`);
  return value;
});
const usesWhitePlate = $derived(bakedWhitePlateSlugs.has(app.slug));
const opticalScale = $derived.by(() => {
  const base = getOpticalScale(app.slug, logo.svg);
  if (framed || usesWhitePlate) return base;
  return Math.min(96, base + 14);
});
const logoDataUri = $derived(
  getPreparedLogoUri(logo.svg, app.slug, app.brand.foreground, isDark),
);
const motionKind = $derived<LogoMotionKind>(motionBySlug[app.slug] ?? "snap");
const shouldAnimate = $derived(animated && size >= 24);
const phaseDelayMs = $derived(hashDelayMs(app.slug));
</script>

<span
	data-app-logo={app.slug}
	class={`app-logo-stage grid shrink-0 place-items-center transition-[background-color] duration-200 ${
		framed
			? usesWhitePlate
				? "rounded-xl bg-white"
				: "rounded-xl bg-[var(--store-logo-plate)]"
			: usesWhitePlate
				? "rounded-xl bg-white"
				: "bg-transparent"
	}`}
	style={`width:${size}px;height:${size}px;--logo-delay:${phaseDelayMs}ms;`}
>
	<img
		src={logoDataUri}
		alt={decorative ? "" : logo.alt}
		data-motion={shouldAnimate ? motionKind : undefined}
		style={`width:${opticalScale}%;height:${opticalScale}%`}
		class={`app-logo-mark object-contain select-none ${className}`}
		width={size}
		height={size}
		decoding="async"
	/>
</span>

<style>
	.app-logo-stage {
		perspective: 240px;
	}

	.app-logo-mark {
		transform-origin: center;
		will-change: transform;
	}

	/* Per-Brand Subtle Living Micro-Choreographies (GPU transform only, calm rest window) */
	.app-logo-mark[data-motion="blossom"] {
		animation: logo-blossom 5.8s cubic-bezier(0.22, 1, 0.36, 1) var(--logo-delay, 0ms) infinite;
	}

	.app-logo-mark[data-motion="twinkle"] {
		animation: logo-twinkle 5.2s cubic-bezier(0.22, 1, 0.36, 1) var(--logo-delay, 0ms) infinite;
	}

	.app-logo-mark[data-motion="beat"] {
		animation: logo-beat 4.8s cubic-bezier(0.22, 1, 0.36, 1) var(--logo-delay, 0ms) infinite;
	}

	.app-logo-mark[data-motion="flip"] {
		animation: logo-flip 5.6s cubic-bezier(0.22, 1, 0.36, 1) var(--logo-delay, 0ms) infinite;
	}

	.app-logo-mark[data-motion="pop"] {
		animation: logo-pop 5.1s cubic-bezier(0.22, 1, 0.36, 1) var(--logo-delay, 0ms) infinite;
	}

	.app-logo-mark[data-motion="wiggle"] {
		animation: logo-wiggle 5.4s cubic-bezier(0.22, 1, 0.36, 1) var(--logo-delay, 0ms) infinite;
	}

	.app-logo-mark[data-motion="glide"] {
		animation: logo-glide 5.3s cubic-bezier(0.22, 1, 0.36, 1) var(--logo-delay, 0ms) infinite;
	}

	.app-logo-mark[data-motion="snap"] {
		animation: logo-snap 5.5s cubic-bezier(0.22, 1, 0.36, 1) var(--logo-delay, 0ms) infinite;
	}

	.app-logo-mark[data-motion="shield"] {
		animation: logo-shield 5.8s cubic-bezier(0.22, 1, 0.36, 1) var(--logo-delay, 0ms) infinite;
	}

	@keyframes logo-blossom {
		0%, 70%, 100% { transform: rotate(0deg) scale(1); }
		84% { transform: rotate(60deg) scale(1.06); }
		93% { transform: rotate(56deg) scale(1); }
		98% { transform: rotate(60deg) scale(1); }
	}

	@keyframes logo-twinkle {
		0%, 72%, 100% { transform: scale(1) rotate(0deg); }
		82% { transform: scale(1.1) rotate(10deg); }
		90% { transform: scale(0.96) rotate(-4deg); }
	}

	@keyframes logo-beat {
		0%, 68%, 100% { transform: scale(1, 1); }
		76% { transform: scale(1.08, 0.92); }
		83% { transform: scale(0.95, 1.09); }
		90% { transform: scale(1.04, 0.97); }
	}

	@keyframes logo-flip {
		0%, 70%, 100% { transform: rotateY(0deg) scale(1); }
		82% { transform: rotateY(34deg) scale(1.04); }
		91% { transform: rotateY(-14deg) scale(1.02); }
	}

	@keyframes logo-pop {
		0%, 72%, 100% { transform: translateY(0) rotate(0deg) scale(1); }
		82% { transform: translateY(-2.5px) rotate(-6deg) scale(1.07); }
		91% { transform: translateY(0.5px) rotate(3deg) scale(0.99); }
	}

	@keyframes logo-wiggle {
		0%, 72%, 100% { transform: rotate(0deg) translateY(0); }
		79% { transform: rotate(-8deg) translateY(-1.5px); }
		86% { transform: rotate(7deg) translateY(-1px); }
		92% { transform: rotate(-3deg) translateY(0); }
	}

	@keyframes logo-glide {
		0%, 72%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
		83% { transform: translate3d(2px, -2.5px, 0) rotate(-5deg) scale(1.05); }
		92% { transform: translate3d(-0.5px, 0.5px, 0) rotate(1deg); }
	}

	@keyframes logo-snap {
		0%, 74%, 100% { transform: translateY(0) scale(1); }
		83% { transform: translateY(-2.5px) scale(1.07); }
		91% { transform: translateY(0.5px) scale(0.98); }
	}

	@keyframes logo-shield {
		0%, 72%, 100% { transform: scale(1); }
		83% { transform: scale(1.08); }
		91% { transform: scale(0.97); }
	}

	:global([data-tab-hidden="true"]) .app-logo-mark,
	:global([data-modal-open="true"]) .app-logo-mark {
		animation-play-state: paused !important;
	}

	@media (prefers-reduced-motion: reduce) {
		.app-logo-mark {
			animation: none !important;
			transform: none !important;
		}
	}
</style>
