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
	size="icon"
	class="theme-eclipse-btn group relative inline-grid size-9 min-h-0 cursor-pointer place-items-center rounded-[5px] !border-0 !bg-transparent p-0 text-foreground shadow-none transition-[background-color,transform] duration-200 hover:!bg-[var(--store-surface-elevated)] active:scale-92 focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[4px]"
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
	<svg
		class="size-[18px] overflow-visible"
		viewBox="0 0 24 24"
		fill="none"
		aria-hidden="true"
	>
		<mask id="store-theme-eclipse-mask">
			<rect x="0" y="0" width="24" height="24" fill="white" />
			<circle
				class="eclipse-cutout"
				cx="24"
				cy="8"
				r="6.5"
				fill="black"
			/>
		</mask>
		<circle
			class="eclipse-core"
			cx="12"
			cy="12"
			r="5.2"
			fill="currentColor"
			mask="url(#store-theme-eclipse-mask)"
		/>
		<g
			class="eclipse-rays"
			stroke="currentColor"
			stroke-width="1.85"
			stroke-linecap="round"
		>
			<line x1="12" y1="2.2" x2="12" y2="4.2" />
			<line x1="12" y1="19.8" x2="12" y2="21.8" />
			<line x1="4.9" y1="4.9" x2="6.35" y2="6.35" />
			<line x1="17.65" y1="17.65" x2="19.1" y2="19.1" />
			<line x1="2.2" y1="12" x2="4.2" y2="12" />
			<line x1="19.8" y1="12" x2="21.8" y2="12" />
			<line x1="4.9" y1="19.1" x2="6.35" y2="17.65" />
			<line x1="17.65" y1="6.35" x2="19.1" y2="4.9" />
		</g>
	</svg>
</Button>

<style>
	:global(.theme-eclipse-btn) .eclipse-core {
		transform-origin: center;
		transition: transform 380ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	:global(.theme-eclipse-btn) .eclipse-cutout {
		transition: transform 380ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	:global(.theme-eclipse-btn) .eclipse-rays {
		transform-origin: center;
		transition:
			transform 380ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 240ms ease;
	}

	/* Light mode active -> show crisp Crescent Moon (click to enter Dark mode) */
	:global(.theme-eclipse-btn[data-dark="false"]) .eclipse-core {
		transform: scale(1.42);
	}

	:global(.theme-eclipse-btn[data-dark="false"]) .eclipse-cutout {
		transform: translate(-8px, 1px);
	}

	:global(.theme-eclipse-btn[data-dark="false"]) .eclipse-rays {
		opacity: 0;
		transform: rotate(-45deg) scale(0.45);
	}

	/* Dark mode active -> show radiant Sun (click to enter Light mode) */
	:global(.theme-eclipse-btn[data-dark="true"]) .eclipse-core {
		transform: scale(0.95);
	}

	:global(.theme-eclipse-btn[data-dark="true"]) .eclipse-cutout {
		transform: translate(6px, -6px);
	}

	:global(.theme-eclipse-btn[data-dark="true"]) .eclipse-rays {
		opacity: 1;
		transform: rotate(0deg) scale(1);
	}

	:global(.theme-eclipse-btn[data-dark="true"]:hover) .eclipse-rays {
		transform: rotate(22deg) scale(1.04);
	}

	:global(.theme-eclipse-btn[data-dark="false"]:hover) .eclipse-core {
		transform: scale(1.42) rotate(-12deg);
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.theme-eclipse-btn) .eclipse-core,
		:global(.theme-eclipse-btn) .eclipse-cutout,
		:global(.theme-eclipse-btn) .eclipse-rays {
			transition: none;
		}
	}
</style>
