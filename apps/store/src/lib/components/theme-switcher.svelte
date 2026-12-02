<script lang="ts">
import { Button } from "@mulverse/ui/components/ui/button";
import { onMount } from "svelte";
import { m } from "#lib/paraglide/messages.js";
import {
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import { getStoreIsDark, toggleStoreTheme } from "#lib/theme.svelte.js";

let locale = $state<StoreLocale>(getStoreLocale());
const isDark = $derived(getStoreIsDark());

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
	size="icon"
	class="size-9 cursor-pointer rounded-full border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] text-foreground shadow-none hover:border-foreground/35 hover:bg-muted/70"
	aria-label={isDark
		? m.theme_switch_to_light({}, { locale })
		: m.theme_switch_to_dark({}, { locale })}
	aria-pressed={isDark}
	onclick={toggleStoreTheme}
>
	{#if isDark}
		<svg
			class="size-4"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="1.75"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<circle cx="12" cy="12" r="4" />
			<path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
		</svg>
	{:else}
		<svg
			class="size-4"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="1.75"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" />
		</svg>
	{/if}
</Button>
