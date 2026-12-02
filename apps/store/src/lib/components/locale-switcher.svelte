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

let locale = $state<StoreLocale>(getStoreLocale());
const targetLocale = $derived<StoreLocale>(locale === "en" ? "ar" : "en");
const targetLabel = $derived(
  targetLocale === "ar"
    ? m.locale_arabic({}, { locale })
    : m.locale_english({}, { locale }),
);

function toggleLocale(): void {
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
	class="inline-flex h-auto min-h-0 cursor-pointer items-center justify-center !border-0 !bg-transparent px-0 py-[6px] text-[clamp(14px,1.08vw,17px)] font-medium leading-none tracking-[0.02em] text-foreground shadow-none transition-opacity duration-[var(--duration-fast)] [transition-timing-function:var(--ease-standard)] hover:opacity-[0.62] focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[5px]"
	aria-label={m.locale_switch_label({ language: targetLabel }, { locale })}
	onclick={toggleLocale}
>
	{targetLocale.toUpperCase()}
</Button>
