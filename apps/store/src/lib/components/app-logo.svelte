<script lang="ts" module>
import { getText, type App } from "@mulverse/catalog";
import { findBrandAsset } from "@mulverse/catalog/brands";
import type { StoreLocale } from "#lib/i18n.js";
import { getInternalLogoCss } from "./logo-animations.js";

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
  "grok-api",
  "cursor-api",
  "openrouter",
  "resend",
  "framer",
  "mobbin",
  "elevenreader",
  "readwise",
  "github-education",
  "codex-api",
  "starzplay",
  "github",
  "render",
  "posthog",
  "sentry",
  "vercel",
  "photoroom",
  "midjourney",
  "windsurf",
  "steam",
  "roblox",
  "ea-play",
  "max-hbo",
  "x-premium",
  "pangram",
  "tradingview",
  "krea",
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
  "grok-api": "#111216",
  "cursor-api": "#111216",
  openrouter: "#111216",
  resend: "#111216",
  framer: "#111216",
  mobbin: "#111216",
  elevenreader: "#111216",
  readwise: "#111216",
  "github-education": "#111216",
  "codex-api": "#111216",
  starzplay: "#111216",
  github: "#111216",
  render: "#111216",
  posthog: "#111216",
  sentry: "#111216",
  vercel: "#111216",
  photoroom: "#111216",
  midjourney: "#111216",
  windsurf: "#111216",
  steam: "#111216",
  roblox: "#111216",
  "ea-play": "#111216",
  "max-hbo": "#111216",
  "x-premium": "#111216",
  pangram: "#111216",
  tradingview: "#131722",
  krea: "#111216",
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
  "grok-api": "#F5F7FC",
  "cursor-api": "#F5F7FC",
  openrouter: "#F5F7FC",
  resend: "#F5F7FC",
  framer: "#F5F7FC",
  mobbin: "#F5F7FC",
  elevenreader: "#F5F7FC",
  readwise: "#F5F7FC",
  "github-education": "#F5F7FC",
  "codex-api": "#F5F7FC",
  starzplay: "#F5F7FC",
  github: "#F5F7FC",
  render: "#F5F7FC",
  posthog: "#F5F7FC",
  sentry: "#F5F7FC",
  vercel: "#F5F7FC",
  photoroom: "#F5F7FC",
  midjourney: "#F5F7FC",
  windsurf: "#F5F7FC",
  steam: "#F5F7FC",
  roblox: "#F5F7FC",
  "ea-play": "#F5F7FC",
  "max-hbo": "#F5F7FC",
  "x-premium": "#F5F7FC",
  pangram: "#F5F7FC",
  tradingview: "#F5F7FC",
  krea: "#F5F7FC",
};

const darkBrandContrastOverrides: Record<string, string> = {
  edx: "#F5F7FC",
  skillshare: "#00FF84",
  kahoot: "#9B6BFF",
  kaspersky: "#00C4A7",
  coursera: "#3B82F6",
  "stc-tv": "#C084FC",
  "pia-vpn": "#4ADE80",
  langsmith: "#34D399",
};

const preparedUriCache = new Map<string, string>();
const scaleCache = new Map<string, number>();

const visibilityCallbacks = new WeakMap<Element, (visible: boolean) => void>();
let sharedVisibilityObserver: IntersectionObserver | null = null;
const tabVisibilityListeners = new Set<(visible: boolean) => void>();
let tabVisibilityBound = false;

function observeLogoVisibility(
  el: Element,
  callback: (visible: boolean) => void,
): () => void {
  if (typeof IntersectionObserver === "undefined") {
    callback(true);
    return () => {};
  }
  if (!sharedVisibilityObserver) {
    sharedVisibilityObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibilityCallbacks.get(entry.target)?.(entry.isIntersecting);
        }
      },
      { rootMargin: "64px 0px", threshold: 0.01 },
    );
  }
  visibilityCallbacks.set(el, callback);
  sharedVisibilityObserver.observe(el);
  return () => {
    visibilityCallbacks.delete(el);
    sharedVisibilityObserver?.unobserve(el);
  };
}

function observeTabVisibility(
  callback: (visible: boolean) => void,
): () => void {
  if (typeof document === "undefined") {
    callback(true);
    return () => {};
  }
  if (!tabVisibilityBound) {
    tabVisibilityBound = true;
    document.addEventListener("visibilitychange", () => {
      const visible = !document.hidden;
      for (const listener of tabVisibilityListeners) {
        listener(visible);
      }
    });
  }
  callback(!document.hidden);
  tabVisibilityListeners.add(callback);
  return () => {
    tabVisibilityListeners.delete(callback);
  };
}

function isBlackish(value: string): boolean {
  return /^(?:black|#000|#000000|#010101|#111216|#1a222d|#24292f|#412991)$/i.test(
    value.trim(),
  );
}

function getOpticalScale(slug: string, svg: string): number {
  const cached = scaleCache.get(slug);
  if (cached !== undefined) return cached;

  let scale = 78;
  const vbMatch = svg.match(/viewBox=["']([^"']+)["']/i);
  if (vbMatch) {
    const parts = vbMatch[1]
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      const aspect = parts[2] / parts[3];
      if (aspect >= 2.2) {
        scale = 98;
      } else if (aspect >= 1.45) {
        scale = 94;
      } else if (denseSquareSlugs.has(slug)) {
        scale = 82;
      } else {
        scale = 78;
      }
    }
  } else if (denseSquareSlugs.has(slug)) {
    scale = 82;
  }

  scaleCache.set(slug, scale);
  return scale;
}

/**
 * Expands the SVG viewBox by a consistent 14% safe margin on every side so
 * rotating, scaling, or bouncing internal paths NEVER clip against the <img> box.
 * Preserves the exact original coordinate space for gradients and clipPaths.
 */
function padSvgViewBox(svg: string): string {
  return svg.replace(
    /\bviewBox=(["'])([^"']+)\1/i,
    (full, quote, raw: string) => {
      const parts = raw
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      if (
        parts.length !== 4 ||
        parts.some((n) => !Number.isFinite(n)) ||
        parts[2] <= 0 ||
        parts[3] <= 0
      ) {
        return full;
      }
      const [minX, minY, width, height] = parts;
      const pad = Math.max(width, height) * 0.14;
      const next = [
        +(minX - pad).toFixed(2),
        +(minY - pad).toFixed(2),
        +(width + pad * 2).toFixed(2),
        +(height + pad * 2).toFixed(2),
      ].join(" ");
      return `viewBox=${quote}${next}${quote}`;
    },
  );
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
    (appSlug === "tiktok" ||
      appSlug === "kimi" ||
      appSlug === "kimi-api" ||
      appSlug === "wink" ||
      appSlug === "udemy" ||
      appSlug === "poe")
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

  // Disney+ uses deep navy #01147c + dark-navy arc gradient in light mode; flip to luminous white & cyan arc in dark mode
  if (appSlug === "disney-plus" && isDark) {
    return svg
      .replace(/\bfill=(["'])#01147c\1/gi, "fill=$1#F5F7FC$1")
      .replace(/stop-color=(["'])#021192\1/gi, "stop-color=$1#38BDF8$1")
      .replace(/stop-color=(["'])#021096\1/gi, "stop-color=$1#38BDF8$1")
      .replace(/stop-color=(["'])#010cb4\1/gi, "stop-color=$1#60A5FA$1")
      .replace(/stop-color=(["'])#0008ce\1/gi, "stop-color=$1#7DD3FC$1")
      .replace(/stop-color=(["'])#0006d7\1/gi, "stop-color=$1#BAE6FD$1")
      .replace(/stop-color=(["'])#0004e1\1/gi, "stop-color=$1#E0F2FE$1")
      .replace(/stop-color=(["'])#0001fa\1/gi, "stop-color=$1#FFFFFF$1")
      .replace(/stop-color=(["'])#0000fe\1/gi, "stop-color=$1#FFFFFF$1")
      .replace(/stop-color=(["'])#0f1eff\1/gi, "stop-color=$1#67E8F9$1");
  }

  // Cursor isometric cube uses a white center arrow in light mode; invert arrow to deep ink on dark mode
  if ((appSlug === "cursor" || appSlug === "cursor-api") && isDark) {
    return svg
      .replace(/\bfill=(["'])#111216\1/gi, "fill=$1#F5F7FC$1")
      .replace(/\bfill=(["'])#FFFFFF\1/gi, "fill=$1#0B0D12$1");
  }

  // Granola keeps white accents while flipping dark primary ink on dark canvases
  if (appSlug === "granola" && isDark) {
    return svg.replace(/\bfill=(["'])#1E1E1E\1/gi, "fill=$1#F7F7F2$1");
  }

  // Single-color brand marks whose official dark tones lose legibility on matte-black #040405
  if (isDark && darkBrandContrastOverrides[appSlug]) {
    const contrastHex = darkBrandContrastOverrides[appSlug];
    return svg.replace(
      /(<svg\b[^>]*\bfill=)(["'])[^"']+\2/i,
      `$1$2${contrastHex}$2`,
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
      return next.replace(/\bfill=(["'])(.*?)\1/gi, (attribute, quote, fill) =>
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
      return next.replace(/\bfill=(["'])(.*?)\1/gi, (attribute, quote, fill) =>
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

function injectInternalAnimation(svg: string, appSlug: string): string {
  const css = getInternalLogoCss(appSlug).replace(/\s+/g, " ").trim();
  const withOverflow = /\boverflow=/i.test(svg)
    ? svg
    : svg.replace(/<svg\b/i, '<svg overflow="visible"');
  return withOverflow.replace(/(<svg\b[^>]*>)/i, `$1<style>${css}</style>`);
}

function getPreparedLogoUri(
  svg: string,
  appSlug: string,
  brandForeground: string,
  isDark: boolean,
  animated: boolean,
  padded = true,
): string {
  const key = `${appSlug}:${isDark ? "d" : "l"}:${animated ? "a" : "s"}:${padded ? "p" : "r"}`;
  const cached = preparedUriCache.get(key);
  if (cached) return cached;

  const themedMarkup = prepareSvgMarkup(svg, appSlug, brandForeground, isDark);
  const sizedMarkup = padded ? padSvgViewBox(themedMarkup) : themedMarkup;
  const markup = animated
    ? injectInternalAnimation(sizedMarkup, appSlug)
    : sizedMarkup;
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  preparedUriCache.set(key, uri);
  return uri;
}

function buildFallbackMonogramSvg(app: App): string {
  const letters = (app.brand.monogram || app.slug.slice(0, 2) || "MV")
    .slice(0, 3)
    .toUpperCase()
    .replace(/[<>&"']/g, "");
  const bg = (app.brand.background || "#18181B").replace(/[<>&"']/g, "");
  const fg = (app.brand.foreground || "#FAFAFA").replace(/[<>&"']/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" rx="16" fill="${bg}"/><text x="32" y="38" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="700" fill="${fg}">${letters}</text></svg>`;
}

export function getPreparedAppLogoUri(
  app: App,
  _locale: StoreLocale,
  isDark: boolean,
): string | null {
  const svg = app.assets?.logoSvg ?? findBrandAsset(app.slug)?.logoSvg;
  if (!svg) {
    const customImg = app.assets?.images?.[0]?.src;
    if (customImg) return customImg;
    return getPreparedLogoUri(
      buildFallbackMonogramSvg(app),
      app.slug,
      app.brand.foreground,
      isDark,
      false,
      false,
    );
  }
  return getPreparedLogoUri(
    svg,
    app.slug,
    app.brand.foreground,
    isDark,
    false,
    false,
  );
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
const customImageSrc = $derived(
  !app.assets?.logoSvg ? (app.assets?.images?.[0]?.src ?? null) : null,
);
const svgMarkup = $derived.by(() => {
  const inlineSvg = app.assets?.logoSvg;
  if (inlineSvg) return inlineSvg;
  const fallback = findBrandAsset(app.slug)?.logoSvg;
  if (fallback) return fallback;
  return buildFallbackMonogramSvg(app);
});
const logoAlt = $derived(decorative ? "" : getText(app.name, locale));
const usesWhitePlate = $derived(bakedWhitePlateSlugs.has(app.slug));
const opticalScale = $derived.by(() => {
  if (customImageSrc) return 90;
  const base = getOpticalScale(app.slug, svgMarkup);
  if (framed || usesWhitePlate) return base;
  return Math.min(100, base + 18);
});

let stageEl = $state<HTMLSpanElement | null>(null);
let isInView = $state(false);
let isTabVisible = $state(true);

const wantsAnimation = $derived(animated && size >= 24);

$effect(() => {
  if (!wantsAnimation || !stageEl) {
    isInView = false;
    return;
  }
  const stopIntersect = observeLogoVisibility(stageEl, (visible) => {
    isInView = visible;
  });
  const stopTab = observeTabVisibility((visible) => {
    isTabVisible = visible;
  });
  return () => {
    stopIntersect();
    stopTab();
  };
});

const shouldAnimate = $derived(wantsAnimation && isInView && isTabVisible);
const logoDataUri = $derived(
  customImageSrc ??
    getPreparedLogoUri(
      svgMarkup,
      app.slug,
      app.brand.foreground,
      isDark,
      shouldAnimate,
    ),
);
</script>

<span
	bind:this={stageEl}
	data-app-logo={app.slug}
	class={`grid shrink-0 place-items-center transition-[background-color] duration-200 ${
		framed
			? usesWhitePlate
				? "rounded-xl bg-white"
				: "rounded-xl bg-muted"
			: usesWhitePlate
				? "rounded-xl bg-white"
				: "bg-transparent"
	}`}
	style={`width:${size}px;height:${size}px;`}
>
	<img
		src={logoDataUri}
		alt={logoAlt}
		style={`width:${opticalScale}%;height:${opticalScale}%`}
		class={`object-contain select-none ${className}`}
		width={size}
		height={size}
		decoding="async"
	/>
</span>
