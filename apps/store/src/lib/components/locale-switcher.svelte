<script lang="ts">
import { Button } from "@mulverse/ui/components/ui/button";
import { onMount } from "svelte";
import { m } from "#lib/paraglide/messages.js";
import {
  getStoreLocale,
  setStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import { pulseMascot } from "#lib/mascot.svelte.js";

let locale = $state<StoreLocale>(getStoreLocale());
const targetLocale = $derived<StoreLocale>(locale === "en" ? "ar" : "en");
const targetLabel = $derived(
  targetLocale === "ar"
    ? m.locale_arabic({}, { locale })
    : m.locale_english({}, { locale }),
);

function toggleLocale(): void {
  pulseMascot(420);
  locale = targetLocale;
  setStoreLocale(locale);
}

onMount(() => {
  const updateLocale = () => {
    locale = getStoreLocale();
  };
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
  return () =>
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
});
</script>

<Button
	variant="ghost"
	class="group/flip inline-flex h-9 min-h-0 cursor-pointer items-center gap-1.5 rounded-[5px] !border-0 !bg-transparent px-2.5 text-[13px] font-medium leading-none text-foreground shadow-none transition-[background-color,transform] duration-200 hover:!bg-[var(--store-surface-elevated)] active:scale-95 focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[4px]"
	aria-label={m.locale_switch_label({ language: targetLabel }, { locale })}
	onclick={toggleLocale}
>
	<svg
		class="size-3.5 shrink-0 text-muted-foreground transition-colors duration-200 group-hover/flip:text-foreground"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="1.7"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		<circle cx="12" cy="12" r="9.5" />
		<path d="M2.5 12h19" />
		<path d="M12 2.5a14.5 14.5 0 0 1 0 19 14.5 14.5 0 0 1 0-19Z" />
	</svg>
	<span class="inline-flex items-center overflow-hidden px-[0.12em] py-[0.22em] -mx-[0.12em] -my-[0.22em] align-middle [perspective:500px]">
		<span
			class="relative inline-grid leading-[1.25] [transform-style:preserve-3d] transition-transform duration-[420ms] [transition-timing-function:cubic-bezier(0.4,0,0.1,1)] group-hover/flip:[transform:rotateX(90deg)] group-focus-visible/flip:[transform:rotateX(90deg)] motion-reduce:transition-none motion-reduce:group-hover/flip:transform-none"
		>
			<span
				class="col-start-1 row-start-1 inline-flex items-center whitespace-nowrap [backface-visibility:hidden] transition-[transform,opacity] duration-[420ms] group-hover/flip:-translate-y-full group-hover/flip:opacity-0 motion-reduce:transition-none motion-reduce:group-hover/flip:translate-y-0 motion-reduce:group-hover/flip:opacity-100"
			>
				{targetLabel}
			</span>
			<span
				class="col-start-1 row-start-1 inline-flex origin-bottom items-center whitespace-nowrap [backface-visibility:hidden] [transform:rotateX(-90deg)_translateY(50%)] opacity-0 transition-[transform,opacity] duration-[420ms] group-hover/flip:opacity-100 motion-reduce:hidden"
				aria-hidden="true"
			>
				{targetLabel}
			</span>
		</span>
	</span>
</Button>
