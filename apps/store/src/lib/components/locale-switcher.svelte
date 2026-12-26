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
	class="inline-flex h-auto min-h-9 min-w-9 cursor-pointer items-center justify-center !border-0 !bg-transparent px-1.5 py-[6px] text-[1.34em] font-medium leading-none text-foreground shadow-none transition-[opacity,color,background-color,border-color,box-shadow,transform] duration-[var(--duration-fast)] [transition-timing-function:var(--ease-standard)] hover:!bg-transparent hover:opacity-[0.62] focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[5px] sm:min-h-0 sm:min-w-0 sm:px-0 max-[480px]:text-[1.12em]"
	aria-label={m.locale_switch_label({ language: targetLabel }, { locale })}
	onclick={toggleLocale}
>
	{targetLocale.toUpperCase()}
</Button>
