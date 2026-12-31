<script lang="ts">
import { mulverse } from "@mulverse/content/company";
import { projects } from "@mulverse/content/projects";
import {
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  Textarea,
  toast,
} from "@mulverse/ui";
import CtaButton from "#lib/components/portfolio/cta-button.svelte";
import SeoHead from "#lib/components/seo-head.svelte";
import { submitContactInquiry } from "#lib/api/platform.js";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";

const locale = $derived(getLocale());
const isAr = $derived(locale === "ar");

let inquiryType = $state("projects");
let selectedService = $state("custom");
let fullName = $state("");
let email = $state("");
let message = $state("");
let submitting = $state(false);
let feedback = $state<{ ok: boolean; text: string } | null>(null);
let copiedEmail = $state("");

const inquiryItems = $derived([
  { value: "projects", label: m.contact_type_projects() },
  { value: "enterprise", label: m.contact_type_enterprise() },
  { value: "press", label: m.contact_type_press() },
  { value: "support", label: m.contact_type_support() },
  { value: "general", label: m.contact_type_general() },
]);

const serviceItems = $derived([
  { value: "custom", label: m.contact_service_custom() },
  ...projects.map((p) => ({ value: p.id, label: p.title })),
]);

const showServiceSelect = $derived(
  inquiryType === "projects" || inquiryType === "enterprise",
);

function copyEmail(addr: string): void {
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    void navigator.clipboard.writeText(addr);
    copiedEmail = addr;
    setTimeout(() => {
      copiedEmail = "";
    }, 1500);
  }
}

async function handleSubmit(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  submitting = true;
  feedback = null;

  const inquiryLabel =
    inquiryItems.find((i) => i.value === inquiryType)?.label ?? inquiryType;
  const serviceLabel = showServiceSelect
    ? serviceItems.find((s) => s.value === selectedService)?.label
    : undefined;
  const generatedSubject = serviceLabel
    ? `${inquiryLabel} · ${serviceLabel}`
    : inquiryLabel;

  const res = await submitContactInquiry({
    inquiry_type: inquiryType,
    full_name: fullName,
    email,
    subject: generatedSubject,
    message,
  });
  submitting = false;
  if (res.ok) {
    const text = m.contact_success();
    feedback = { ok: true, text };
    toast.success(text);
    fullName = "";
    email = "";
    message = "";
  } else {
    const text = res.error || m.contact_error();
    feedback = { ok: false, text };
    toast.error(text);
  }
}
</script>

<SeoHead
  title={m.contact_seo_title()}
  description={m.contact_seo_description()}
  path="/c/contact"
  pageType="ContactPage"
  breadcrumbs={[
    { name: isAr ? "الرئيسية" : "Home", path: "/" },
    { name: m.nav_about(), path: "/c/about" },
    { name: isAr ? "تواصل معنا" : "Contact", path: "/c/contact" },
  ]}
/>

<div class="layout-block-inner mx-auto min-h-[100svh] w-full max-w-[var(--layout-width)] pb-20 pt-28 md:pt-36" dir={isAr ? "rtl" : "ltr"}>
  <header class="pb-12">
    <h1 class="text-[clamp(2.5rem,5vw,4.5rem)] font-medium tracking-tight leading-[var(--leading-heading)]">
      {m.contact_heading()}
    </h1>
  </header>

  <div class="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.45fr] lg:gap-16">
    <div class="flex flex-col gap-10">
      <div class="space-y-3">
        <div class="text-[var(--text-label)] font-medium uppercase tracking-[var(--tracking-label)] opacity-55">
          {m.contact_direct_channels()}
        </div>
        <div class="flex flex-col items-start gap-2.5 font-mono text-[var(--text-lead)]">
          {#each [mulverse.contact.generalEmail, mulverse.contact.businessEmail] as addr (addr)}
            <button
              type="button"
              onclick={() => copyEmail(addr)}
              class="inline-flex items-center gap-2.5 transition hover:opacity-65"
            >
              <span dir="ltr">{addr}</span>
              {#if copiedEmail === addr}
                <span class="font-sans text-xs opacity-60">{m.contact_copied()}</span>
              {/if}
            </button>
          {/each}
        </div>
      </div>

      <div class="space-y-4">
        <div class="text-[var(--text-label)] font-medium uppercase tracking-[var(--tracking-label)] opacity-55">
          {m.contact_press_title()}
        </div>
        <div>
          <CtaButton href="/m/press" label={m.newsroom_link_press()} tone="outline" />
        </div>
      </div>
    </div>

    <form onsubmit={handleSubmit} class="flex flex-col gap-5">
      <div class="grid grid-cols-1 gap-5 {showServiceSelect ? 'sm:grid-cols-2' : ''}">
        <div class="flex flex-col gap-2">
          <Label for="contact-type">{m.contact_type_label()}</Label>
          <Select type="single" items={inquiryItems} bind:value={inquiryType}>
            <SelectTrigger id="contact-type" class="h-11 w-full bg-current/[0.04] text-sm">
              {inquiryItems.find((i) => i.value === inquiryType)?.label ?? m.contact_type_projects()}
            </SelectTrigger>
            <SelectContent>
              {#each inquiryItems as item (item.value)}
                <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
              {/each}
            </SelectContent>
          </Select>
        </div>

        {#if showServiceSelect}
          <div class="flex flex-col gap-2">
            <Label for="contact-service">{m.contact_service_label()}</Label>
            <Select type="single" items={serviceItems} bind:value={selectedService}>
              <SelectTrigger id="contact-service" class="h-11 w-full bg-current/[0.04] text-sm">
                {serviceItems.find((i) => i.value === selectedService)?.label ?? m.contact_service_placeholder()}
              </SelectTrigger>
              <SelectContent>
                {#each serviceItems as item (item.value)}
                  <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
                {/each}
              </SelectContent>
            </Select>
          </div>
        {/if}
      </div>

      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div class="flex flex-col gap-2">
          <Label for="contact-name">{m.contact_name_label()}</Label>
          <Input
            id="contact-name"
            class="h-11 bg-current/[0.04]"
            bind:value={fullName}
            required
          />
        </div>
        <div class="flex flex-col gap-2">
          <Label for="contact-email">{m.contact_email_label()}</Label>
          <Input
            id="contact-email"
            type="email"
            dir="ltr"
            class="h-11 bg-current/[0.04]"
            bind:value={email}
            required
          />
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <Label for="contact-message">{m.contact_message_label()}</Label>
        <Textarea
          id="contact-message"
          rows={4}
          class="bg-current/[0.04]"
          bind:value={message}
          required
        />
      </div>

      {#if feedback}
        <p class="text-sm {feedback.ok ? 'text-emerald-600' : 'text-red-500'}" role="status" aria-live="polite">
          {feedback.text}
        </p>
      {/if}

      <div class="pt-2">
        <CtaButton
          type="submit"
          disabled={submitting}
          label={submitting ? m.contact_sending() : m.contact_send()}
        />
      </div>
    </form>
  </div>
</div>
