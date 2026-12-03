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
  "higgsfield",
  "meitu",
  "microsoft-365",
  "windows",
  "xingtu",
]);

const lightColorOverrides: Record<string, string> = {
  chatgpt: "#10A37F",
  "chatgpt-plus": "#10A37F",
  "api-gpt": "#0E7490",
  "codex-astra-api": "#0E7490",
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
  chatgpt: "#34D399",
  "chatgpt-plus": "#34D399",
  "api-gpt": "#56D4EF",
  "codex-astra-api": "#56D4EF",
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

const preparedUriCache = new Map<string, string>();
const scaleCache = new Map<string, number>();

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
  if (isDark && (appSlug === "tiktok" || appSlug === "kimi" || appSlug === "wink")) {
    return svg
      .replace(/\bfill=(["'])(#000|#000000|#010101|#111216)\1/gi, 'fill=$1#F5F7FC$1')
      .replace(/\bstroke=(["'])(#000|#000000|#010101|#111216)\1/gi, 'stroke=$1#F5F7FC$1');
  }

  const override = isDark
    ? darkColorOverrides[appSlug]
    : lightColorOverrides[appSlug];

  if (override) {
    let next = svg;
    const hasBlackStroke = /\bstroke=(["'])(?:black|#000|#000000|#111216)\1/i.test(next);
    if (hasBlackStroke) {
      next = next.replace(
        /\bstroke=(["'])(.*?)\1/gi,
        (attribute, quote, stroke) =>
          isBlackish(stroke) ? `stroke=${quote}${override}${quote}` : attribute,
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
      return hasBlackStroke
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
};

  let {
    app,
    locale,
    size = 48,
    className = "",
    decorative = false,
    framed = false,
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
</script>

<span
	data-app-logo={app.slug}
	class={`grid shrink-0 place-items-center overflow-hidden transition-[background-color] duration-200 ${
		framed
			? usesWhitePlate
				? "rounded-xl bg-white"
				: "rounded-xl bg-[var(--store-logo-plate)]"
			: usesWhitePlate
				? "rounded-xl bg-white"
				: "bg-transparent"
	}`}
	style={`width:${size}px;height:${size}px`}
>
	<img
		src={logoDataUri}
		alt={decorative ? "" : logo.alt}
		style={`width:${opticalScale}%;height:${opticalScale}%`}
		class={`object-contain ${className}`}
		width={size}
		height={size}
		decoding="async"
	/>
</span>
