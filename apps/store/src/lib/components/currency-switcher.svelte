<script lang="ts">
import { page } from "$app/state";
import {
  getStoreCurrency,
  getStoreCurrencyMeta,
  setStoreCurrency,
  STORE_CURRENCY_OPTIONS,
  type StoreDisplayCurrency,
} from "#lib/currency.svelte.js";
import { getStoreLocale } from "#lib/i18n.js";

const locale = $derived(getStoreLocale());
const currentCurrency = $derived(
  getStoreCurrency(page.data.visitorCurrency as string | undefined),
);
const activeMeta = $derived(getStoreCurrencyMeta(currentCurrency));

let menuOpen = $state(false);
let containerEl = $state<HTMLDivElement | null>(null);
let closeTimer: ReturnType<typeof setTimeout> | null = null;
let lastHoverOpenAt = 0;

function clearCloseTimer(): void {
  if (closeTimer !== null) {
    clearTimeout(closeTimer);
    closeTimer = null;
  }
}

function handlePointerEnter(event: PointerEvent): void {
  if (event.pointerType === "touch") return;
  clearCloseTimer();
  if (!menuOpen) {
    menuOpen = true;
    lastHoverOpenAt = Date.now();
  }
}

function handlePointerLeave(event: PointerEvent): void {
  if (event.pointerType === "touch") return;
  clearCloseTimer();
  closeTimer = setTimeout(() => {
    menuOpen = false;
    closeTimer = null;
  }, 140);
}

function handleTriggerClick(): void {
  clearCloseTimer();
  if (menuOpen && Date.now() - lastHoverOpenAt < 250) {
    return;
  }
  menuOpen = !menuOpen;
}

function selectCurrency(next: StoreDisplayCurrency): void {
  clearCloseTimer();
  menuOpen = false;
  if (next === currentCurrency) return;
  setStoreCurrency(next);
}

function handleWindowPointerDown(event: PointerEvent): void {
  if (!menuOpen || !containerEl) return;
  const target = event.target as Node | null;
  if (target && !containerEl.contains(target)) {
    clearCloseTimer();
    menuOpen = false;
  }
}

function handleWindowKeyDown(event: KeyboardEvent): void {
  if (menuOpen && event.key === "Escape") {
    clearCloseTimer();
    menuOpen = false;
  }
}
</script>

<svelte:window
  onpointerdown={handleWindowPointerDown}
  onkeydown={handleWindowKeyDown}
/>

<div
  bind:this={containerEl}
  role="presentation"
  class="relative inline-flex items-center"
  onpointerenter={handlePointerEnter}
  onpointerleave={handlePointerLeave}
>
  <button
    type="button"
    aria-haspopup="menu"
    aria-expanded={menuOpen}
    aria-label={locale === "ar"
      ? `العملة (${activeMeta.menuNameAr})`
      : `Currency (${activeMeta.menuNameEn})`}
    data-currency-trigger={currentCurrency}
    onclick={handleTriggerClick}
    class="inline-flex h-auto min-h-0 cursor-pointer items-center gap-[0.26em] !border-0 !bg-transparent px-0 py-[6px] text-[1.18em] font-medium leading-none text-foreground shadow-none transition-[opacity,color,transform] duration-[var(--duration-fast)] [transition-timing-function:var(--ease-standard)] hover:!bg-transparent hover:opacity-[0.62] focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[5px]"
  >
    <span class="whitespace-nowrap">
      {locale === "ar" ? "العملة" : "Currency"}
    </span>
    <span class="font-mono text-[0.78em] font-semibold opacity-70">
      {locale === "ar" ? activeMeta.triggerLabelAr : activeMeta.triggerLabelEn}
    </span>
    <svg
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      class={`size-[0.58em] opacity-60 transition-transform duration-200 ${menuOpen ? "rotate-180" : ""}`}
      aria-hidden="true"
    >
      <path d="M3 4.5 6 7.5 9 4.5" />
    </svg>
  </button>

  {#if menuOpen}
    <div
      role="presentation"
      class="absolute end-0 top-full z-50 pt-2.5"
      onpointerenter={handlePointerEnter}
    >
      <div
        role="menu"
        aria-label={locale === "ar" ? "اختر العملة" : "Select currency"}
        class="min-w-[12.25rem] overflow-hidden rounded-xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface-modal)]/96 py-1 shadow-[0_16px_44px_-16px_oklch(0_0_0/0.28)] backdrop-blur-xl"
      >
        {#each STORE_CURRENCY_OPTIONS as item (item.code)}
          {@const active = currentCurrency === item.code}
          <button
            type="button"
            role="menuitemradio"
            aria-checked={active}
            data-currency-option={item.code}
            onclick={() => selectCurrency(item.code)}
            class={`flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-start text-[12.5px] leading-snug transition-colors ${
              active
                ? "bg-foreground/[0.06] font-semibold text-foreground"
                : "font-medium text-foreground/72 hover:bg-foreground/[0.04] hover:text-foreground"
            }`}
          >
            <span class="whitespace-nowrap">
              {locale === "ar" ? item.menuNameAr : item.menuNameEn}
            </span>
            <span class="inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-foreground/55">
              <span>{locale === "ar" ? item.symbolAr : item.symbolEn}</span>
              <span
                class={`size-1.5 rounded-full transition-opacity ${
                  active ? "bg-foreground opacity-100" : "opacity-0"
                }`}
                aria-hidden="true"
              ></span>
            </span>
          </button>
        {/each}
      </div>
    </div>
  {/if}
</div>
