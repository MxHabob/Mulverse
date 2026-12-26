<script lang="ts" module>
import { Logo as getJaibLogoSvg } from "@mulverse/catalog/apps/jaib/assets/logo";
import binanceLogoRaw from "#lib/assets/binance-logo.svg?raw";
import jawaliLogoRaw from "#lib/assets/jawali-logo.svg?raw";

function toDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// Clean official Jaib SVG from @mulverse/catalog (remove fixed utility class so it scales cleanly)
const cleanJaibSvg = getJaibLogoSvg().replace(/\sclass="[^"]*"/i, "");
const jaibUri = toDataUri(cleanJaibSvg);

// Official Jawali SVG from jawali.com.ye (adapt deep indigo #322173 to crisp white in dark mode while keeping amber #f39000/#fac600)
const jawaliLightUri = toDataUri(jawaliLogoRaw);
const jawaliDarkUri = toDataUri(jawaliLogoRaw.replace(/#322173/gi, "#F5F7FC"));

// Official Binance SVG
const binanceUri = toDataUri(binanceLogoRaw);
</script>

<script lang="ts">
import { getStoreIsDark } from "#lib/theme.svelte.js";

type Props = {
  methodId: string;
  size?: number;
  class?: string;
};

let { methodId, size = 34, class: className = "" }: Props = $props();

const isDark = $derived(getStoreIsDark());
const logoSpec = $derived.by(() => {
  if (methodId === "jeeb" || methodId === "jaib") {
    return {
      src: jaibUri,
      width: Math.round(size * 2.4),
      height: size,
      alt: "Jaib",
    };
  }
  if (methodId === "jawali") {
    return {
      src: isDark ? jawaliDarkUri : jawaliLightUri,
      width: Math.round(size * 1.19),
      height: size,
      alt: "Jawali",
    };
  }
  if (methodId === "binance") {
    return {
      src: binanceUri,
      width: Math.round(size * 3.1),
      height: Math.round(size * 0.62),
      alt: "Binance",
    };
  }
  return null;
});
</script>

{#if logoSpec}
	<span
		class={`inline-flex shrink-0 items-center justify-center ${className}`}
		style={`height:${size}px;`}
		aria-hidden="true"
	>
		<img
			src={logoSpec.src}
			alt=""
			width={logoSpec.width}
			height={logoSpec.height}
			style={`height:${logoSpec.height}px;`}
			class="w-auto max-w-full object-contain select-none"
			decoding="async"
		/>
	</span>
{:else}
	<span
		class={`grid shrink-0 place-items-center text-foreground ${className}`}
		style={`width:${size}px;height:${size}px`}
		aria-hidden="true"
	>
		<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="size-5">
			<circle cx="12" cy="12" r="8.5" />
			<path d="M12 7.5v9M9 10.5h6" />
		</svg>
	</span>
{/if}
