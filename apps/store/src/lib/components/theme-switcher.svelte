<script lang="ts">
import { onMount } from "svelte";
import { Button } from "@mulverse/ui/components/ui/button";
import { m } from "#lib/paraglide/messages.js";
import {
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";

const storageKey = "mulverse-store-theme";
let isDark = $state(false);
let locale = $state<StoreLocale>(getStoreLocale());

function applyTheme(dark: boolean): void {
  isDark = dark;
  document.documentElement.classList.toggle("dark", dark);
}

onMount(() => {
  isDark = document.documentElement.classList.contains("dark");
  const updateLocale = () => {
    locale = getStoreLocale();
  };
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
  return () => window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
});

function toggleTheme(): void {
  const nextTheme = !isDark;
  applyTheme(nextTheme);
  try {
    localStorage.setItem(storageKey, nextTheme ? "dark" : "light");
  } catch (error) {
    console.error("Unable to save the store theme preference.", error);
  }
}
</script>

<Button
	variant="ghost"
	class="inline-flex [direction:ltr] items-center gap-[5px] !border-0 !bg-transparent px-0 py-[6px] text-[1.34em] font-medium leading-none tracking-[0.02em] text-foreground transition-[opacity,color,background-color,border-color,box-shadow,transform] duration-[var(--duration-fast)] [transition-timing-function:var(--ease-standard)] hover:opacity-[0.62] focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[5px]"
	aria-label={isDark
		? m.theme_switch_to_light({}, { locale })
		: m.theme_switch_to_dark({}, { locale })}
	aria-pressed={isDark}
	onclick={toggleTheme}
>
	{isDark ? 'W' : 'B'}
	<span
		class="h-[0.6em] w-[0.6em] flex-[0_0_auto] rounded-full border border-current bg-background transition-colors duration-[var(--duration-normal)]"
		aria-hidden="true"
	></span>
</Button>
