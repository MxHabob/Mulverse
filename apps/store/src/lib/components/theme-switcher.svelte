<script lang="ts">
import { Button } from "@mulverse/ui/components/ui/button";
import { onMount } from "svelte";
import { m } from "#lib/paraglide/messages.js";
import {
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import { pulseMascot } from "#lib/mascot.svelte.js";
import { getStoreIsDark, toggleStoreTheme } from "#lib/theme.svelte.js";

let locale = $state<StoreLocale>(getStoreLocale());
const isDark = $derived(getStoreIsDark());

function handleToggle(): void {
  pulseMascot(420);
  toggleStoreTheme();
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
	class="inline-flex h-auto min-h-0 cursor-pointer items-center gap-[5px] !border-0 !bg-transparent px-0 py-[6px] text-[1.34em] font-medium leading-none tracking-[0.02em] text-foreground shadow-none [direction:ltr] transition-[opacity,color,background-color,border-color,box-shadow,transform] duration-[var(--duration-fast)] [transition-timing-function:var(--ease-standard)] hover:opacity-[0.62] focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[5px]"
	aria-label={isDark
		? m.theme_switch_to_light({}, { locale })
		: m.theme_switch_to_dark({}, { locale })}
	aria-pressed={isDark}
	onclick={handleToggle}
>
	{isDark ? "W" : "B"}
	<span
		class="h-[0.6em] w-[0.6em] flex-[0_0_auto] rounded-full border border-current bg-background transition-colors duration-[var(--duration-normal)]"
		aria-hidden="true"
	></span>
</Button>
