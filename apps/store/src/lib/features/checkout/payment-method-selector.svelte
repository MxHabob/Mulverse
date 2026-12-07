<script lang="ts">
import { getText } from "@mulverse/catalog";
import { Check } from "@mulverse/ui/icons";
import {
  isPaymentMethodConfigured,
  type LocalTransferMethod,
} from "#lib/config/order-config.js";
import WalletMark from "#lib/components/wallet-mark.svelte";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  methods: readonly LocalTransferMethod[];
  selectedMethodId: string | null;
  locale: StoreLocale;
  onSelect: (methodId: string) => void;
};

let { methods, selectedMethodId, locale, onSelect }: Props = $props();
</script>

<div
  role="radiogroup"
  aria-label={m.checkout_wallet_heading({}, { locale })}
  class="grid grid-cols-1 overflow-hidden rounded-2xl border border-border/70 bg-card/70 shadow-sm backdrop-blur-xl sm:grid-cols-2 sm:divide-x sm:divide-border/50 sm:rtl:divide-x-reverse"
>
  {#each methods as method (method.id)}
    {@const isSelected = selectedMethodId === method.id}
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      data-selected={isSelected ? "true" : "false"}
      onclick={() => onSelect(method.id)}
      class="group relative flex cursor-pointer flex-col justify-between gap-4 border-b border-border/50 bg-transparent p-5 text-start outline-none transition-[background-color] duration-220 hover:bg-foreground/[0.03] last:border-b-0 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring data-[selected=true]:bg-foreground/[0.05] sm:border-b-0"
    >
      <span
        class="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] origin-left scale-x-0 bg-foreground transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[selected=true]:scale-x-100 motion-reduce:transition-none rtl:origin-right"
        aria-hidden="true"
      ></span>

      <div class="flex items-center justify-between gap-3">
        <div class="transition-transform duration-[260ms] group-hover:-translate-y-px group-hover:scale-[1.04] group-data-[selected=true]:-translate-y-px group-data-[selected=true]:scale-[1.04] motion-reduce:transform-none">
          <WalletMark methodId={method.id} size={30} />
        </div>

        <span
          class={`grid size-5 shrink-0 place-items-center rounded-full border transition-all duration-220 ${
            isSelected
              ? "scale-100 border-foreground bg-foreground text-background"
              : "border-border bg-transparent group-hover:border-foreground/45"
          }`}
          aria-hidden="true"
        >
          {#if isSelected}
            <Check class="size-3 stroke-[3]" />
          {/if}
        </span>
      </div>

      <div class="space-y-0.5">
        <div class="text-[15px] font-semibold text-foreground">
          {getText(method.name, locale)}
        </div>
        {#if !isPaymentMethodConfigured(method)}
          <div class="text-[12.5px] font-medium text-foreground/58">
            {m.checkout_wallet_pending({}, { locale })}
          </div>
        {/if}
      </div>
    </button>
  {/each}
</div>
