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
  tile?: boolean;
};

let {
  app,
  locale,
  size = 40,
  className = "",
  decorative = false,
  tile = true,
}: Props = $props();

const iconTiles: Record<string, { background: string }> = {
  "apple-music": { background: "#FA243C" },
  "apple-tv": { background: "#000000" },
  "tidal": { background: "#000000" },
  "youtube-music": { background: "#FF0033" },
  "bandcamp": { background: "#408294" },
  "soundcloud": { background: "#FF5500" },
  "amazon-music": { background: "#25D1DA" },
  "paramount-plus": { background: "#0064FF" },
  "babbel": { background: "#FF6B2B" },
  "brilliant": { background: "#0055FF" },
  "steam": { background: "#66C0F4" },
  "epic-games": { background: "#313131" },
  "roblox": { background: "#000000" },
  "minecraft": { background: "#62B47A" },
  "nintendo": { background: "#E60012" },
  "ea-play": { background: "#000000" },
  "github-copilot": { background: "#24292F" },
  "anthropic": { background: "#191919" },
  "elevenlabs": { background: "#000000" },
  "peacock": { background: "#000000" },
  "beatbloom": { background: "#FA243C" },
  "popcorn-club": { background: "#000000" },
  "soundnest": { background: "#000000" },
  "notion": { background: "#111111" },
  "audiowave": { background: "#FF0033" },
  "tempo-plus": { background: "#408294" },
  "tracktide": { background: "#FF5500" },
  "lyricloom": { background: "#25D1DA" },
  "cloudarcade": { background: "#66C0F4" },
  "gamevault": { background: "#313131" },
  "partyplay": { background: "#000000" },
  "pixelquest": { background: "#62B47A" },
  "retroverse": { background: "#E60012" },
  "playforge": { background: "#000000" },
  "streamora": { background: "#000000" },
  "drama-cloud": { background: "#0064FF" },
  "languagekit": { background: "#FF6B2B" },
  "mathmosaic": { background: "#0055FF" },
  "gemini": { background: "#4285F4" },
  "nova-ai": { background: "#4285F4" },
  "codenest-ai": { background: "#24292F" },
  "sageflow-ai": { background: "#191919" },
  "voicecraft-ai": { background: "#000000" },
  "anthropic": { background: "#191919" },
  "openai": { background: "#412991" },
  "paramount-plus": { background: "#0064FF" },
  "amazon-music": { background: "#25D1DA" },
  "babbel": { background: "#FF6B2B" },
  "brilliant": { background: "#0055FF" },
  "capcut": { background: "#06C7C9" },
};

const logo = $derived.by(() => {
  const value = getLogo(app.slug, locale);
  if (!value) throw new Error(`Missing logo for app "${app.slug}".`);
  return value;
});
const iconTile = $derived(tile ? iconTiles[app.slug] : undefined);
</script>

{#if iconTile}
  <span
    class="grid shrink-0 place-items-center overflow-hidden rounded-[10px]"
    style={`width:${size}px;height:${size}px;background-color:${iconTile.background}`}
  >
    <img
      src={logo.dataUri}
      alt={decorative ? "" : logo.alt}
      class="size-[68%] object-contain brightness-0 invert"
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
    />
  </span>
{:else}
  <img
    src={logo.dataUri}
    alt={decorative ? "" : logo.alt}
    class={className}
    width={size}
    height={size}
    loading="lazy"
    decoding="async"
  />
{/if}
