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
	variant="outline"
	size="sm"
	class="h-9 min-w-[4.5rem] cursor-pointer rounded-full border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] px-3.5 text-xs font-medium text-foreground shadow-none hover:border-foreground/35 hover:bg-muted/70"
	aria-label={m.locale_switch_label({ language: targetLabel }, { locale })}
	onclick={toggleLocale}
>
	{targetLabel}
</Button>
