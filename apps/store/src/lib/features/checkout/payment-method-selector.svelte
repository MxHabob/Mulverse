<script lang="ts">
import { getText } from "@mulverse/catalog";
import { Check } from "@mulverse/ui/icons";
import type { LocalTransferMethod } from "#lib/config/order-config.js";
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
  class="grid grid-cols-3 divide-x divide-border/60 rtl:divide-x-reverse"
>
  {#each methods as method (method.id)}
    {@const isSelected = selectedMethodId === method.id}
    {@const label = getText(method.name, locale)}
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      aria-label={label}
      title={label}
      data-selected={isSelected ? "true" : "false"}
      onclick={() => onSelect(method.id)}
      class="group relative flex cursor-pointer items-center justify-center p-3 pt-7 outline-none transition-colors hover:bg-muted focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring data-[selected=true]:bg-muted sm:p-4 sm:pt-7"
    >
      <WalletMark methodId={method.id} size={28} />
      <span
        class={`absolute top-2 end-2 grid size-4 shrink-0 place-items-center rounded-full border ${
          isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border text-transparent"
        }`}
        aria-hidden="true"
      >
        {#if isSelected}
          <Check class="size-2.5 stroke-[3]" />
        {/if}
      </span>
    </button>
  {/each}
</div>
