<script lang="ts">
import { mulverse } from "@mulverse/content/company";
import SeoHead from "#lib/components/seo-head.svelte";
import { submitContactInquiry } from "#lib/api/platform.js";
import { getLocale } from "#lib/paraglide/runtime.js";

const locale = $derived(getLocale());
const isAr = $derived(locale === "ar");

let inquiryType = $state("enterprise");
let fullName = $state("");
let email = $state("");
let companyName = $state("");
let subject = $state("");
let message = $state("");
let submitting = $state(false);
let feedback = $state<{ ok: boolean; text: string } | null>(null);

async function handleSubmit(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  submitting = true;
  feedback = null;
  const res = await submitContactInquiry({
    inquiry_type: inquiryType,
    full_name: fullName,
    email,
    company_name: companyName || undefined,
    subject,
    message,
  });
  submitting = false;
  if (res.ok) {
    feedback = {
      ok: true,
      text: isAr
        ? "تم استلام رسالتك بنجاح. سيتواصل معك الفريق المختص."
        : "Your inquiry has been received. Our team will respond shortly.",
    };
    fullName = "";
    email = "";
    companyName = "";
    subject = "";
    message = "";
  } else {
    feedback = {
      ok: false,
      text:
        res.error || (isAr ? "تعذر إرسال الرسالة." : "Unable to send inquiry."),
    };
  }
}
</script>

<SeoHead
  title={isAr ? "تواصل معنا | مولفيرس" : "Contact | MULVERSE"}
  description={isAr
    ? "تواصل مع فريق مولفيرس للاستفسارات المؤسسية والصحفية والشراكات."
    : "Contact MULVERSE for enterprise deployments, press inquiries, partnerships, and support."}
  path="/c/contact"
/>

<div class="mx-auto max-w-5xl px-6 py-28 md:py-36" dir={isAr ? "rtl" : "ltr"}>
  <header class="border-b border-current/15 pb-10">
    <p class="font-mono text-xs uppercase tracking-[0.2em] opacity-60">
      {isAr ? "الشركة · التواصل" : "Company · Contact"}
    </p>
    <h1 class="mt-4 text-4xl font-semibold tracking-tight md:text-6xl">
      {isAr ? "تواصل مع مولفيرس." : "Get in touch with MULVERSE."}
    </h1>
    <p class="mt-4 max-w-2xl text-base leading-relaxed opacity-75">
      {isAr
        ? "للمبيعات المؤسسية، التواصل الإعلامي، الشراكات الاستراتيجية، أو الدعم الفني."
        : "Reach our teams for enterprise deployments, press & media inquiries, strategic partnerships, or technical support."}
    </p>
  </header>

  <div class="mt-10 grid grid-cols-1 gap-10 md:grid-cols-[1fr_1.4fr]">
    <div class="flex flex-col gap-6 text-sm">
      <div class="rounded-xl border border-current/15 p-5 space-y-2">
        <div class="font-mono text-xs uppercase opacity-60">
          {isAr ? "البريد الرسمي" : "Direct Channels"}
        </div>
        <p class="font-mono">{mulverse.contact.generalEmail}</p>
        <p class="font-mono opacity-75">{mulverse.contact.businessEmail}</p>
      </div>
      <div class="rounded-xl border border-current/15 p-5 space-y-2">
        <div class="font-mono text-xs uppercase opacity-60">
          {isAr ? "المكتب الصحفي" : "Press & Media"}
        </div>
        <p class="opacity-75">
          {isAr
            ? "للحصول على الشعارات الرسمية والمواد الإعلامية المعتمدة، تفضل بزيارة المكتبة الصحفية."
            : "Download official logos, brand guidelines, and product media from our Press Kit."}
        </p>
        <a href="/m/press" class="inline-block underline underline-offset-4">
          {isAr ? "الانتقال إلى المكتبة الصحفية" : "Open Press Kit →"}
        </a>
      </div>
    </div>

    <form onsubmit={handleSubmit} class="rounded-xl border border-current/15 p-6 flex flex-col gap-4">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <label for="contact-type" class="text-xs opacity-70">{isAr ? "نوع الطلب" : "Inquiry Type"}</label>
          <select
            id="contact-type"
            class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
            bind:value={inquiryType}
          >
            <option value="enterprise">{isAr ? "حلول المؤسسات" : "Enterprise & Sales"}</option>
            <option value="press">{isAr ? "الصحافة والإعلام" : "Press & Media"}</option>
            <option value="partnership">{isAr ? "الشراكات" : "Partnerships"}</option>
            <option value="support">{isAr ? "الدعم الفني" : "Technical Support"}</option>
            <option value="general">{isAr ? "استفسار عام" : "General"}</option>
          </select>
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="contact-name" class="text-xs opacity-70">{isAr ? "الاسم الكامل *" : "Full Name *"}</label>
          <input
            id="contact-name"
            class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
            bind:value={fullName}
            required
          />
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <label for="contact-email" class="text-xs opacity-70">{isAr ? "البريد الإلكتروني *" : "Email *"}</label>
          <input
            id="contact-email"
            type="email"
            class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
            bind:value={email}
            required
          />
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="contact-company" class="text-xs opacity-70">{isAr ? "الشركة / المؤسسة" : "Organization"}</label>
          <input
            id="contact-company"
            class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
            bind:value={companyName}
          />
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="contact-subject" class="text-xs opacity-70">{isAr ? "الموضوع *" : "Subject *"}</label>
        <input
          id="contact-subject"
          class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
          bind:value={subject}
          required
        />
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="contact-message" class="text-xs opacity-70">{isAr ? "الرسالة *" : "Message *"}</label>
        <textarea
          id="contact-message"
          rows={4}
          class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
          bind:value={message}
          required
        ></textarea>
      </div>

      {#if feedback}
        <p class="text-xs {feedback.ok ? 'text-emerald-500' : 'text-red-500'}">
          {feedback.text}
        </p>
      {/if}

      <button
        type="submit"
        disabled={submitting}
        class="self-start rounded-full border border-current px-6 py-2.5 text-sm font-medium transition hover:bg-current/10 disabled:opacity-50"
      >
        {submitting ? (isAr ? "جاري الإرسال..." : "Sending...") : (isAr ? "إرسال الرسالة" : "Send Message")}
      </button>
    </form>
  </div>
</div>
