<script lang="ts">
import { Button } from "@mulverse/ui/components/ui/button";
import { defaultStoreOrderConfig } from "#lib/config/order-config.js";
import type { StoreLocale } from "#lib/i18n.js";
import {
  buildWhatsappOrderUrl,
  openWhatsappDirect,
} from "#lib/order/order-flow.js";

type Props = {
  locale: StoreLocale;
};

let { locale }: Props = $props();

const whatsappMessage = $derived(
  locale === "ar"
    ? "مرحباً، أرغب بالاستفسار عن الاشتراكات المتاحة حالياً."
    : "Hello, I would like to inquire about currently available subscriptions.",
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

<section class="store-container py-12 sm:py-16">
  <div
    class="mx-auto max-w-xl rounded-2xl border border-[var(--store-hairline)] bg-[var(--store-surface-elevated)] px-6 py-10 text-center sm:px-8 sm:py-12"
  >
    <div
      class="mx-auto mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--store-hairline)] bg-background/60 text-foreground/80"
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
      {locale === "ar"
        ? "يتم تحديث الباقات والأسعار حالياً"
        : "Live catalog & pricing are updating"}
    </h2>

    <p class="mt-2.5 text-[14.5px] leading-relaxed text-foreground/70">
      {locale === "ar"
        ? "نعمل حالياً على تحديث باقات وأسعار مالفيرس. يمكنك إعادة المحاولة بعد لحظات أو التواصل معنا عبر واتساب للطلب الفوري."
        : "We are currently updating Mulverse plans and pricing. Please retry shortly or message us on WhatsApp for immediate assistance."}
    </p>

    <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
      <Button
        variant="secondary"
        class="h-10 cursor-pointer rounded-full border border-[var(--store-hairline)] bg-background px-6 text-[13.5px] font-medium text-foreground shadow-none hover:bg-background/80"
        onclick={retryLoad}
      >
        {locale === "ar" ? "إعادة المحاولة" : "Retry"}
      </Button>

      {#if whatsappUrl}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onclick={handleWhatsappClick}
          class="inline-flex h-10 items-center justify-center rounded-full bg-foreground px-6 text-[13.5px] font-medium text-background transition-opacity hover:opacity-90"
        >
          {locale === "ar" ? "تواصل عبر واتساب" : "Contact on WhatsApp"}
        </a>
      {/if}
    </div>
  </div>
</section>
