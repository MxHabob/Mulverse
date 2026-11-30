<script lang="ts">
import { getLogo } from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import type { StoreLocale } from "#lib/i18n.js";

type Props = {
  app: App;
  locale: StoreLocale;
  size?: number;
  className?: string;
  decorative?: boolean;
};

let {
  app,
  locale,
  size = 48,
  className = "",
  decorative = false,
}: Props = $props();

const whiteLogoSlugs = new Set([
  "apple-tv",
  "github-copilot",
  "elevenlabs",
  "notion",
  "openai",
  "tidal",
]);

function isBlack(value: string): boolean {
  return /^(?:black|#000|#000000)$/i.test(value.trim());
}

function prepareLogoSvg(svg: string, appSlug: string, brandColor: string): string {
  const fills = [...svg.matchAll(/\bfill=(["'])(.*?)\1/gi)].map((match) => match[2]);
  const visibleFills = fills.filter(
    (fill) => fill.toLowerCase() !== "none" && !fill.toLowerCase().startsWith("url("),
  );
  const logoColor = whiteLogoSlugs.has(appSlug) ? "#FFFFFF" : brandColor;

  if (visibleFills.length === 0 && fills.length === 0) {
    return svg.replace(/<svg\b/i, `<svg fill="${logoColor}"`);
  }

  if (visibleFills.length > 0 && visibleFills.every(isBlack)) {
    return svg.replace(/\bfill=(["'])(.*?)\1/gi, (attribute, quote, fill) =>
      isBlack(fill) ? `fill=${quote}${logoColor}${quote}` : attribute,
    );
  }

  return svg;
}

const logo = $derived.by(() => {
  const value = getLogo(app.slug, locale);
  if (!value) throw new Error(`Missing logo for app "${app.slug}".`);
  return value;
});
const preparedLogo = $derived(prepareLogoSvg(logo.svg, app.slug, app.brand.foreground));
const logoDataUri = $derived(
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(preparedLogo)}`,
);
</script>

<span
  class="grid shrink-0 place-items-center rounded-xl"
  style={`width:${size}px;height:${size}px`}
>
  <img
    src={logoDataUri}
    alt={decorative ? "" : logo.alt}
    class={`size-[80%] object-contain ${className}`}
    width={size}
    height={size}
    loading="lazy"
    decoding="async"
  />
</span>
