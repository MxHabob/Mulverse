<script lang="ts">
import { ChevronDown } from "@mulverse/ui/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@mulverse/ui/components/ui/dropdown-menu";
import { page } from "$app/state";
import {
  getStoreCurrency,
  setStoreCurrency,
  STORE_CURRENCY_OPTIONS,
} from "#lib/currency.svelte.js";
import { getStoreDirection, getStoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

const locale = $derived(getStoreLocale());
const direction = $derived(getStoreDirection(locale));
const currentCurrency = $derived(
  getStoreCurrency(page.data.visitorCurrency as string | undefined),
);
const currencyNames = {
  YER: m.store_currency_yer_name,
  SAR: m.store_currency_sar_name,
  USD: m.store_currency_usd_name,
};
const activeCurrencyName = $derived(
  currencyNames[currentCurrency]({}, { locale }),
);

function selectCurrency(value: string): void {
  const nextCurrency = STORE_CURRENCY_OPTIONS.find(
    (option) => option === value,
  );

  if (nextCurrency && nextCurrency !== currentCurrency) {
    setStoreCurrency(nextCurrency);
  }
}
</script>

<DropdownMenu>
  <DropdownMenuTrigger
    data-currency-trigger={currentCurrency}
    aria-label={m.store_currency_switcher_aria_label(
      { currency: activeCurrencyName },
      { locale },
    )}
    class="inline-flex h-auto min-h-9 cursor-pointer items-center gap-[0.26em] !border-0 !bg-transparent px-1.5 py-[6px] text-[1.24em] font-medium leading-none text-foreground shadow-none transition-[opacity,color,transform] duration-[var(--duration-fast)] [transition-timing-function:var(--ease-standard)] hover:!bg-transparent hover:opacity-[0.62] focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[5px] sm:min-h-0 sm:px-0 max-[480px]:text-[1.08em]"
  >
    <span class="whitespace-nowrap max-[479px]:hidden">
      {m.checkout_currency_label({}, { locale })}
    </span>
    <span class="whitespace-nowrap font-mono text-[0.92em] min-[480px]:hidden">
      {currentCurrency}
    </span>
    <ChevronDown
      class="size-[0.58em] opacity-60 transition-transform duration-200"
      aria-hidden="true"
    />
  </DropdownMenuTrigger>

  <DropdownMenuContent
    dir={direction}
    align={direction === "rtl" ? "start" : "end"}
    sideOffset={6}
    aria-label={m.store_currency_menu_label({}, { locale })}
    class="min-w-[11.5rem] max-w-[calc(100vw-1.5rem)]"
  >
    <DropdownMenuRadioGroup
      value={currentCurrency}
      onValueChange={selectCurrency}
    >
      {#each STORE_CURRENCY_OPTIONS as item (item)}
        <DropdownMenuRadioItem
          value={item}
          closeOnSelect
          data-currency-option={item}
          class="w-full justify-between gap-3 py-2.5 pl-3.5 pr-9 text-start text-[12.5px] leading-snug focus-visible:outline-none"
        >
          <span class="whitespace-nowrap">
            {currencyNames[item]({}, { locale })}
          </span>
          <span class="ms-auto shrink-0 font-mono text-[11px] text-muted-foreground">
            {item}
          </span>
        </DropdownMenuRadioItem>
      {/each}
    </DropdownMenuRadioGroup>
  </DropdownMenuContent>
</DropdownMenu>
