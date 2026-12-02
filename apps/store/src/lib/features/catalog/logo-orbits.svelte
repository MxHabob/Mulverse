<script lang="ts">
import { getText } from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import { onMount } from "svelte";
import { formatStorePrice } from "#lib/catalog-format.js";
import { getAppMetrics } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import type { StoreLocale } from "#lib/i18n.js";
import { setMascotMood } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  primaryRow: readonly App[];
  secondaryRow: readonly App[];
  locale: StoreLocale;
  collapsed?: boolean;
  paused?: boolean;
  onSelect: (app: App, originEl?: HTMLElement | null) => void;
};

let {
  primaryRow,
  secondaryRow,
  locale,
  collapsed = false,
  paused = false,
  onSelect,
}: Props = $props();

let sectionEl = $state<HTMLElement | null>(null);
let previewApp = $state<App | null>(null);
let inViewport = $state(true);
let tabHidden = $state(false);
let isWideViewport = $state(true);

const activePrimaryRow = $derived(
  isWideViewport ? primaryRow.slice(0, 22) : primaryRow.slice(0, 14),
);
const activeSecondaryRow = $derived(
  isWideViewport ? secondaryRow.slice(0, 22) : [],
);
const isPaused = $derived(collapsed || paused || !inViewport || tabHidden);

const previewMetrics = $derived(
  previewApp ? getAppMetrics(previewApp) : undefined,
);
const previewPrice = $derived(
  previewMetrics?.startingOffer?.price
    ? formatStorePrice(previewMetrics.startingOffer.price, locale)
    : undefined,
);

onMount(() => {
  const media = window.matchMedia("(min-width: 640px)");
  const syncMedia = () => {
    isWideViewport = media.matches;
  };
  syncMedia();
  media.addEventListener("change", syncMedia);

  const syncVisibility = () => {
    tabHidden = document.hidden;
  };
  syncVisibility();
  document.addEventListener("visibilitychange", syncVisibility);

  let observer: IntersectionObserver | undefined;
  if (typeof IntersectionObserver !== "undefined" && sectionEl) {
    observer = new IntersectionObserver(
      (entries) => {
        inViewport = entries.some((entry) => entry.isIntersecting);
      },
      { rootMargin: "80px 0px" },
    );
    observer.observe(sectionEl);
  }

  return () => {
    media.removeEventListener("change", syncMedia);
    document.removeEventListener("visibilitychange", syncVisibility);
    observer?.disconnect();
  };
});

function handleEnter(app: App): void {
  previewApp = app;
  setMascotMood("wink");
}

function handleLeave(): void {
  previewApp = null;
  setMascotMood("idle");
}
</script>

{#snippet orbitTile(app: App, duplicate: boolean)}
	{@const name = getText(app.name, locale)}
	{@const metrics = getAppMetrics(app)}
	<button
		type="button"
		tabindex={duplicate ? -1 : 0}
		aria-hidden={duplicate ? "true" : undefined}
		aria-label={duplicate ? undefined : `${m.store_open_details({}, { locale })} ${name}`}
		style={`--orbit-accent:${metrics.accentColor}`}
		class="group relative grid size-14 shrink-0 cursor-pointer place-items-center border border-[var(--store-hairline)] bg-[var(--store-logo-plate)] shadow-[var(--store-logo-plate-shadow)] transition-[transform,border-color,box-shadow] duration-200 ease-out hover:z-10 hover:-translate-y-1 hover:scale-105 hover:border-[color-mix(in_oklch,var(--orbit-accent)_65%,var(--store-hairline-strong))] hover:shadow-[0_12px_28px_-10px_color-mix(in_oklch,var(--orbit-accent)_50%,transparent)] active:scale-95 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:size-[3.85rem]"
		onpointerenter={() => handleEnter(app)}
		onpointerleave={handleLeave}
		onfocus={() => handleEnter(app)}
		onblur={handleLeave}
		onclick={(event) => onSelect(app, event.currentTarget)}
	>
		<span
			class="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
			style="background: radial-gradient(circle at 50% 50%, color-mix(in oklch, var(--orbit-accent) 16%, transparent), transparent 72%);"
			aria-hidden="true"
		></span>
		<span class="relative z-[1] grid place-items-center">
			<AppLogo {app} {locale} size={46} framed={false} decorative />
		</span>
	</button>
{/snippet}

<section
	bind:this={sectionEl}
	inert={collapsed}
	aria-hidden={collapsed ? "true" : undefined}
	data-orbit-paused={isPaused ? "true" : undefined}
	class={`relative bg-[color-mix(in_oklch,var(--store-surface-subtle)_72%,transparent)] [contain:layout_style] ${
		collapsed
			? "pointer-events-none h-0 overflow-hidden border-y-0 py-0 opacity-0 [content-visibility:hidden]"
			: "border-y border-[var(--store-hairline)] py-4 sm:py-5"
	}`}
	aria-label={m.store_orbits_label({}, { locale })}
>
	<!-- Live Interactive Readout Bar (Desktop/Tablet) -->
	<div class="store-container mb-3 hidden h-6 items-center justify-between text-xs sm:flex">
		<div class="flex items-center gap-2 text-muted-foreground">
			<span class="size-1.5 rounded-full bg-primary/80" aria-hidden="true"></span>
			{#if previewApp}
				<span class="font-semibold text-foreground" dir="auto">
					{getText(previewApp.name, locale)}
				</span>
				{#if previewPrice}
					<span class="text-muted-foreground/60">·</span>
					<span class="store-nums text-muted-foreground">
						{m.store_starts_from({}, { locale })} {previewPrice}
					</span>
				{/if}
			{:else}
				<span>{m.store_orbits_hint({}, { locale })}</span>
			{/if}
		</div>
	</div>

	<div class="store-orbit-mask space-y-2.5 sm:space-y-3" dir="ltr">
		<div class="store-orbit-row overflow-hidden py-1">
			<div class="store-orbit-track" style="--orbit-duration: 58s">
				<div class="flex shrink-0 items-center gap-2.5 pe-2.5 sm:gap-3 sm:pe-3">
					{#each activePrimaryRow as app (app.id)}
						{@render orbitTile(app, false)}
					{/each}
				</div>
				<div
					class="store-orbit-duplicate flex shrink-0 items-center gap-2.5 pe-2.5 sm:gap-3 sm:pe-3"
					aria-hidden="true"
				>
					{#each activePrimaryRow as app (`dup-1-${app.id}`)}
						{@render orbitTile(app, true)}
					{/each}
				</div>
			</div>
		</div>

		{#if activeSecondaryRow.length > 0}
			<div class="store-orbit-row hidden overflow-hidden py-1 sm:block">
				<div
					class="store-orbit-track"
					data-direction="reverse"
					style="--orbit-duration: 66s"
				>
					<div class="flex shrink-0 items-center gap-3 pe-3">
						{#each activeSecondaryRow as app (app.id)}
							{@render orbitTile(app, false)}
						{/each}
					</div>
					<div
						class="store-orbit-duplicate flex shrink-0 items-center gap-3 pe-3"
						aria-hidden="true"
					>
						{#each activeSecondaryRow as app (`dup-2-${app.id}`)}
							{@render orbitTile(app, true)}
						{/each}
					</div>
				</div>
			</div>
		{/if}
	</div>
</section>
