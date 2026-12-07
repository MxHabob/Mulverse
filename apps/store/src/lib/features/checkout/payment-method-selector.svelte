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
  class="grid grid-cols-1 divide-y divide-border/60 sm:grid-cols-2 sm:divide-x sm:divide-y-0 sm:rtl:divide-x-reverse"
>
  {#each methods as method (method.id)}
    {@const isSelected = selectedMethodId === method.id}
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      data-selected={isSelected ? "true" : "false"}
      onclick={() => onSelect(method.id)}
      class="group flex cursor-pointer items-center justify-between gap-4 p-4 text-start outline-none transition-colors hover:bg-muted focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring data-[selected=true]:bg-muted"
    >
      <div class="flex min-w-0 items-center gap-3">
        <WalletMark methodId={method.id} size={28} />
        <div class="min-w-0 space-y-0.5">
          <div class="text-[15px] font-semibold text-foreground">
            {getText(method.name, locale)}
          </div>
          {#if !isPaymentMethodConfigured(method)}
            <div class="text-xs text-muted-foreground">
              {m.checkout_wallet_pending({}, { locale })}
            </div>
          {/if}
        </div>
      </div>
      <span
        class={`grid size-5 shrink-0 place-items-center rounded-full border ${
          isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border text-transparent"
        }`}
        aria-hidden="true"
      >
        {#if isSelected}
          <Check class="size-3 stroke-[3]" />
        {/if}
      </span>
    </button>
  {/each}
</div>
