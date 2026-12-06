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
  paused?: boolean;
  onSubmitQuery?: (originEl?: HTMLElement | null) => void;
};

let {
  value = $bindable(""),
  locale,
  suggestions,
  paused = false,
  onSubmitQuery,
}: Props = $props();

let rootEl = $state<HTMLDivElement | null>(null);
let inputEl = $state<HTMLInputElement | null>(null);
let isFocused = $state(false);
let reducedMotion = $state(false);
let inViewport = $state(true);
let tabHidden = $state(false);
let typedName = $state("");
let isCaretSolid = $state(false);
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
const currentWordIsRtl = $derived(
  /[\u0600-\u06FF]/.test(
    suggestionNames[
      activeSuggestionIndex % Math.max(1, suggestionNames.length)
    ] ?? "",
  ),
);

function getHumanTypeDelay(word: string, nextIndex: number): number {
  const prevChar = nextIndex > 0 ? word[nextIndex - 1] : "";
  const nextChar = word[nextIndex] ?? "";
  if (nextIndex === 0) return 105;
  if (prevChar === " ") return 138;
  const isShiftTransition =
    /[A-Z]/.test(nextChar) && prevChar !== "" && /[a-z]/.test(prevChar);
  if (isShiftTransition) return 114;
  const rhythm = ((nextChar.charCodeAt(0) * 17 + nextIndex * 29) % 34) - 10;
  return Math.max(52, 74 + rhythm);
}

function getHumanDeleteDelay(remaining: number, total: number): number {
  const deletedSoFar = total - remaining;
  if (deletedSoFar <= 1) return 104;
  if (deletedSoFar === 2) return 60;
  return 34;
}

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
      isCaretSolid = true;
      charIndex = Math.min(currentWord.length, charIndex + 1);
      typedName = currentWord.slice(0, charIndex);

      if (charIndex >= currentWord.length) {
        deleting = true;
        isCaretSolid = false;
        timer = window.setTimeout(step, 1850);
      } else {
        timer = window.setTimeout(
          step,
          getHumanTypeDelay(currentWord, charIndex),
        );
      }
      return;
    }

    isCaretSolid = true;
    charIndex = Math.max(0, charIndex - 1);
    typedName = currentWord.slice(0, charIndex);

    if (charIndex === 0) {
      deleting = false;
      isCaretSolid = false;
      activeSuggestionIndex = (activeSuggestionIndex + 1) % names.length;
      timer = window.setTimeout(step, 380);
    } else {
      timer = window.setTimeout(
        step,
        getHumanDeleteDelay(charIndex, currentWord.length),
      );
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

<div bind:this={rootEl} class="mx-auto w-full max-w-[44rem]">
	<div
		class="group relative flex h-15 items-center rounded-2xl border border-[var(--store-hairline)] bg-[var(--store-surface-elevated)] transition-[border-color,box-shadow,background-color] duration-200 hover:border-[var(--store-hairline-strong)] hover:bg-[var(--store-surface-hover)] focus-within:border-foreground/35 focus-within:bg-[var(--store-surface-elevated)] focus-within:shadow-[0_0_0_3px_color-mix(in_oklch,var(--foreground)_8%,transparent)] sm:h-[4.25rem]"
	>
		<label class="sr-only" for="catalog-search">
			{m.store_search_label({}, { locale })}
		</label>

		<Search
			class="pointer-events-none ms-5 size-5 shrink-0 text-muted-foreground transition-colors group-focus-within:text-foreground sm:ms-6"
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
					} else if (event.key === "Escape") {
						if (value) value = "";
						else inputEl?.blur();
					}
				}}
				class="hero-search-input h-full w-full min-w-0 bg-transparent px-3.5 text-base font-medium text-foreground outline-none placeholder:font-normal placeholder:text-foreground/48 sm:px-4 sm:text-lg [&::-webkit-search-cancel-button]:hidden"
			/>

			{#if showTypewriter}
				<span
					class="pointer-events-none absolute inset-x-3.5 flex items-center gap-2.5 overflow-hidden whitespace-nowrap text-base text-foreground/58 transition-opacity duration-150 group-focus-within:opacity-0 sm:inset-x-4 sm:text-lg"
					aria-hidden="true"
				>
					<span>{m.store_search_prefix({}, { locale })}</span>
					{#if currentSuggestion && typedName.length > 0}
						<span class="inline-flex shrink-0 items-center transition-opacity duration-150">
							<AppLogo
								app={currentSuggestion}
								{locale}
								size={24}
								framed={false}
								decorative
							/>
						</span>
					{/if}
					<span
						dir={currentWordIsRtl ? "rtl" : "ltr"}
						class="inline-flex items-center gap-[2px]"
					>
						<span class="font-semibold text-foreground">{typedName}</span>
						<span
							class={`inline-block h-5 w-[1.75px] bg-foreground ${
								isCaretSolid ? "opacity-100" : "store-caret"
							}`}
							style={shouldAnimateTypewriter ? undefined : "animation-play-state:paused"}
						></span>
					</span>
				</span>
			{/if}
		</div>

		<div class="me-3 flex shrink-0 items-center gap-1.5 sm:me-4">
			{#if value}
				<Button
					variant="ghost"
					size="icon-sm"
					class="size-9 cursor-pointer rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
					aria-label={m.store_search_clear({}, { locale })}
					onclick={clearSearch}
				>
					<X class="size-4.5" aria-hidden="true" />
				</Button>
			{:else}
				<kbd
					class="hidden items-center justify-center rounded-lg border border-[var(--store-hairline-strong)] bg-[var(--canvas)]/85 px-2.5 py-1 font-mono text-xs font-medium text-foreground/65 sm:inline-flex"
					title={m.store_search_shortcut({}, { locale })}
				>
					/
				</kbd>
			{/if}
		</div>
	</div>
</div>

<style>
	.hero-search-input:focus,
	.hero-search-input:focus-visible {
		outline: none;
		box-shadow: none;
	}
</style>
