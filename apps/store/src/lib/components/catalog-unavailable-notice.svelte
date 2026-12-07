<script lang="ts">
import { Button } from "@mulverse/ui/components/ui/button";
import { defaultStoreOrderConfig } from "#lib/config/order-config.js";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";
import {
  buildWhatsappOrderUrl,
  openWhatsappDirect,
} from "#lib/order/order-flow.js";

type Props = {
  locale: StoreLocale;
};

let { locale }: Props = $props();

const whatsappMessage = $derived(
  m.store_catalog_unavailable_whatsapp_message({}, { locale }),
);
const whatsappUrl = $derived(
  buildWhatsappOrderUrl(
    defaultStoreOrderConfig.whatsapp.phoneE164,
    whatsappMessage,
  ),
);

function handleWhatsappClick(event: MouseEvent): void {
  event.preventDefault();
  openWhatsappDirect(
    defaultStoreOrderConfig.whatsapp.phoneE164,
    whatsappMessage,
  );
}

function retryLoad(): void {
  if (typeof window !== "undefined") {
    window.location.reload();
  }
}
</script>

<section class="mx-auto w-full py-12 [max-width:min(92rem,calc(100%_-_2_*_var(--layout-margin)))] sm:py-16">
  <div
    class="mx-auto max-w-xl rounded-2xl border border-border/50 bg-card px-6 py-10 text-center sm:px-8 sm:py-12"
  >
    <div
      class="mx-auto mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full border border-border/50 bg-background/60 text-foreground/80"
      aria-hidden="true"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
        <path d="M21 3v5h-5" />
      </svg>
    </div>

    <h2
      class="text-xl font-semibold tracking-[-0.015em] text-foreground rtl:tracking-normal"
    >
      {m.store_catalog_refresh_title({}, { locale })}
    </h2>

    <p class="mt-2.5 text-[14.5px] leading-relaxed text-foreground/70">
      {m.store_catalog_refresh_description({}, { locale })}
    </p>

    <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
      <Button
        variant="secondary"
        class="h-10 cursor-pointer rounded-full border border-border/50 bg-background px-6 text-[13.5px] font-medium text-foreground shadow-none hover:bg-background/80"
        onclick={retryLoad}
      >
        {m.store_retry({}, { locale })}
      </Button>

      {#if whatsappUrl}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onclick={handleWhatsappClick}
          class="inline-flex h-10 items-center justify-center rounded-full bg-foreground px-6 text-[13.5px] font-medium text-background transition-opacity hover:opacity-90"
        >
          {m.store_contact_whatsapp({}, { locale })}
        </a>
      {/if}
    </div>
  </div>
</section>
