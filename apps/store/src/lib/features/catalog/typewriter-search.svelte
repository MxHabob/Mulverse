<script lang="ts">
import { observeReducedMotion } from "@mulverse/ui";
import { Search, X } from "@mulverse/ui/icons";
import { Button } from "@mulverse/ui/components/ui/button";
import { getText } from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import { onMount } from "svelte";
import AppLogo from "#lib/components/app-logo.svelte";
import type { StoreLocale } from "#lib/i18n.js";
import { setMascotMood } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  value?: string;
  locale: StoreLocale;
  suggestions: readonly App[];
  quickPicks: readonly App[];
  paused?: boolean;
  onPickApp?: (app: App, originEl?: HTMLElement | null) => void;
  onSubmitQuery?: (originEl?: HTMLElement | null) => void;
};

let {
  value = $bindable(""),
  locale,
  suggestions,
  quickPicks,
  paused = false,
  onPickApp,
  onSubmitQuery,
}: Props = $props();

let rootEl = $state<HTMLDivElement | null>(null);
let inputEl = $state<HTMLInputElement | null>(null);
let isFocused = $state(false);
let reducedMotion = $state(false);
let inViewport = $state(true);
let tabHidden = $state(false);
let typedName = $state("");
let activeSuggestionIndex = $state(0);
let charIndex = 0;
let deleting = false;

const suggestionNames = $derived(
  suggestions.map((app) => getText(app.name, locale)),
);
const currentSuggestion = $derived(
  suggestions.length > 0
    ? suggestions[activeSuggestionIndex % suggestions.length]
    : undefined,
);

const showTypewriter = $derived(
  !value && !isFocused && !reducedMotion && suggestionNames.length > 0,
);
const shouldAnimateTypewriter = $derived(
  showTypewriter && inViewport && !tabHidden && !paused,
);

$effect(() => {
  if (isFocused || value.trim().length > 0) {
    setMascotMood("curious");
  } else {
    setMascotMood("idle");
  }
});

onMount(() => {
  const stopMotionObserver = observeReducedMotion((reduced) => {
    reducedMotion = reduced;
  });

  const syncVisibility = () => {
    tabHidden = document.hidden;
  };
  syncVisibility();
  document.addEventListener("visibilitychange", syncVisibility);

  let observer: IntersectionObserver | undefined;
  if (typeof IntersectionObserver !== "undefined" && rootEl) {
    observer = new IntersectionObserver(
      (entries) => {
        inViewport = entries.some((entry) => entry.isIntersecting);
      },
      { rootMargin: "40px 0px" },
    );
    observer.observe(rootEl);
  }

  const handleGlobalKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable)
    ) {
      return;
    }
    event.preventDefault();
    inputEl?.focus();
  };

  window.addEventListener("keydown", handleGlobalKeydown);
  return () => {
    stopMotionObserver();
    document.removeEventListener("visibilitychange", syncVisibility);
    observer?.disconnect();
    window.removeEventListener("keydown", handleGlobalKeydown);
    setMascotMood("idle");
  };
});

$effect(() => {
  const names = suggestionNames;
  if (!shouldAnimateTypewriter || names.length === 0) {
    return;
  }

  let timer = 0;
  let active = true;

  if (activeSuggestionIndex >= names.length) {
    activeSuggestionIndex = 0;
    charIndex = 0;
    deleting = false;
  }

  const step = (): void => {
    if (!active) return;
    const currentWord = names[activeSuggestionIndex % names.length] ?? "";

    if (!deleting) {
      charIndex = Math.min(currentWord.length, charIndex + 1);
      typedName = currentWord.slice(0, charIndex);

      if (charIndex >= currentWord.length) {
        deleting = true;
        timer = window.setTimeout(step, 1650);
      } else {
        timer = window.setTimeout(step, 68);
      }
      return;
    }

    charIndex = Math.max(0, charIndex - 1);
    typedName = currentWord.slice(0, charIndex);

    if (charIndex === 0) {
      deleting = false;
      activeSuggestionIndex = (activeSuggestionIndex + 1) % names.length;
      timer = window.setTimeout(step, 320);
    } else {
      timer = window.setTimeout(step, 38);
    }
  };

  timer = window.setTimeout(step, 240);
  return () => {
    active = false;
    window.clearTimeout(timer);
  };
});

function clearSearch(): void {
  value = "";
  inputEl?.focus();
}
</script>

<div bind:this={rootEl} class="w-full max-w-2xl">
	<div
		class="group relative flex h-13 items-center rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] shadow-[var(--store-specular),0_14px_34px_-22px_oklch(0.12_0.03_264/0.35)] transition-[border-color,box-shadow,background-color] duration-200 hover:border-foreground/30 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/20 sm:h-14"
	>
		<label class="sr-only" for="catalog-search">
			{m.store_search_label({}, { locale })}
		</label>

		<Search
			class="pointer-events-none ms-4 size-4.5 shrink-0 text-muted-foreground transition-colors group-focus-within:text-primary sm:ms-5"
			aria-hidden="true"
		/>

		<div class="relative flex h-full min-w-0 flex-1 items-center">
			<input
				bind:this={inputEl}
				id="catalog-search"
				bind:value
				type="search"
				autocomplete="off"
				spellcheck="false"
				aria-label={m.store_search_label({}, { locale })}
				placeholder={showTypewriter ? "" : m.store_search_placeholder({}, { locale })}
				onfocus={() => (isFocused = true)}
				onblur={() => (isFocused = false)}
				onkeydown={(event) => {
					if (event.key === "Enter" && value.trim()) {
						event.preventDefault();
						onSubmitQuery?.(rootEl);
					}
				}}
				class="h-full w-full min-w-0 bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground/80 sm:text-[15px] [&::-webkit-search-cancel-button]:hidden"
			/>

			{#if showTypewriter}
				<span
					class="pointer-events-none absolute inset-x-3 flex items-center gap-2 overflow-hidden whitespace-nowrap text-sm text-muted-foreground/85 transition-opacity duration-150 group-focus-within:opacity-0 sm:text-[15px]"
					aria-hidden="true"
				>
					<span>{m.store_search_prefix({}, { locale })}</span>
					{#if currentSuggestion && typedName.length > 0}
						<span class="inline-flex shrink-0 items-center transition-opacity duration-150">
							<AppLogo
								app={currentSuggestion}
								{locale}
								size={19}
								framed={false}
								decorative
							/>
						</span>
					{/if}
					<span class="font-medium text-foreground/90" dir="auto">{typedName}</span>
					<span
						class="store-caret inline-block h-4 w-[1.5px] bg-primary"
						style={shouldAnimateTypewriter ? undefined : "animation-play-state:paused"}
					></span>
				</span>
			{/if}
		</div>

		<div class="me-2.5 flex shrink-0 items-center gap-1.5 sm:me-3">
			{#if value}
				<Button
					variant="ghost"
					size="icon-sm"
					class="size-8 cursor-pointer rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
					aria-label={m.store_search_clear({}, { locale })}
					onclick={clearSearch}
				>
					<X class="size-4" aria-hidden="true" />
				</Button>
			{:else}
				<kbd
					class="hidden items-center justify-center rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface-subtle)] px-2.5 py-1 font-sans text-[11px] font-medium text-muted-foreground sm:inline-flex"
					title={m.store_search_shortcut({}, { locale })}
				>
					/
				</kbd>
			{/if}
		</div>
	</div>

	{#if quickPicks.length > 0 && !value}
		<div
			class="scrollbar-none -mx-1 mt-3 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 sm:flex-wrap sm:gap-2 sm:overflow-visible"
		>
			<span class="shrink-0 text-xs text-muted-foreground">
				{m.store_search_quick_label({}, { locale })}:
			</span>
			{#each quickPicks as app (app.id)}
				<button
					type="button"
					class="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--store-hairline)] bg-[var(--store-surface-elevated)]/90 px-2.5 text-xs font-medium text-foreground/85 shadow-[var(--store-specular)] transition-[border-color,background-color,transform] duration-150 hover:-translate-y-px hover:border-primary/50 hover:text-foreground active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					onclick={(event) => {
						if (onPickApp) {
							onPickApp(app, event.currentTarget);
						} else {
							value = getText(app.name, locale);
						}
					}}
				>
					<AppLogo {app} {locale} size={16} framed={false} decorative />
					<span dir="auto">{getText(app.name, locale)}</span>
				</button>
			{/each}
		</div>
	{/if}
</div>
