<script lang="ts">
import { Button } from "@mulverse/ui/components/ui/button";
import { onMount } from "svelte";
import {
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import { pulseMascot } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";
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
	size="icon"
	class="theme-orb-btn group relative inline-grid h-auto w-auto min-h-9 min-w-9 cursor-pointer place-items-center !border-0 !bg-transparent px-1 py-[5px] text-foreground shadow-none transition-[opacity,transform] duration-[var(--duration-fast)] [transition-timing-function:var(--ease-standard)] hover:!bg-transparent hover:opacity-[0.65] active:scale-90 focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[5px] sm:min-h-0 sm:min-w-0 sm:px-0"
	aria-label={isDark
		? m.theme_switch_to_light({}, { locale })
		: m.theme_switch_to_dark({}, { locale })}
	title={isDark
		? m.theme_switch_to_light({}, { locale })
		: m.theme_switch_to_dark({}, { locale })}
	aria-pressed={isDark}
	data-dark={isDark ? "true" : "false"}
	onclick={handleToggle}
>
	<span class="relative grid size-[1.45em] place-items-center" aria-hidden="true">
		<!-- Crisp Sculpted Crescent Moon + Sparkle (visible in Light mode) -->
		<svg
			class="theme-icon-moon col-start-1 row-start-1 size-full"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="1.9"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path
				d="M20.2 14.4A8.2 8.2 0 0 1 9.6 3.8a8.4 8.4 0 1 0 10.6 10.6Z"
				fill="currentColor"
				fill-opacity="0.16"
			/>
			<path
				d="M17.5 4.2v2.4M16.3 5.4h2.4"
				stroke-width="1.65"
			/>
		</svg>

		<!-- Crisp Radiant Sun (visible in Dark mode) -->
		<svg
			class="theme-icon-sun col-start-1 row-start-1 size-full"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="1.9"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<circle cx="12" cy="12" r="4.2" fill="currentColor" fill-opacity="0.2" />
			<line x1="12" y1="2.4" x2="12" y2="4.6" />
			<line x1="12" y1="19.4" x2="12" y2="21.6" />
			<line x1="5.2" y1="5.2" x2="6.75" y2="6.75" />
			<line x1="17.25" y1="17.25" x2="18.8" y2="18.8" />
			<line x1="2.4" y1="12" x2="4.6" y2="12" />
			<line x1="19.4" y1="12" x2="21.6" y2="12" />
			<line x1="5.2" y1="18.8" x2="6.75" y2="17.25" />
			<line x1="17.25" y1="6.75" x2="18.8" y2="5.2" />
		</svg>
	</span>
</Button>

<style>
	:global(.theme-orb-btn) .theme-icon-moon,
	:global(.theme-orb-btn) .theme-icon-sun {
		transform-origin: center;
		transition:
			transform 320ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 220ms ease;
	}

	:global(.theme-orb-btn[data-dark="false"]) .theme-icon-moon {
		opacity: 1;
		transform: scale(1) rotate(0deg);
	}

	:global(.theme-orb-btn[data-dark="false"]) .theme-icon-sun {
		opacity: 0;
		transform: scale(0.55) rotate(-75deg);
	}

	:global(.theme-orb-btn[data-dark="true"]) .theme-icon-moon {
		opacity: 0;
		transform: scale(0.55) rotate(75deg);
	}

	:global(.theme-orb-btn[data-dark="true"]) .theme-icon-sun {
		opacity: 1;
		transform: scale(1) rotate(0deg);
	}

	:global(.theme-orb-btn[data-dark="false"]:hover) .theme-icon-moon {
		transform: scale(1.06) rotate(-12deg);
	}

	:global(.theme-orb-btn[data-dark="true"]:hover) .theme-icon-sun {
		transform: scale(1.06) rotate(24deg);
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.theme-orb-btn) .theme-icon-moon,
		:global(.theme-orb-btn) .theme-icon-sun {
			transition: none;
		}
	}
</style>
