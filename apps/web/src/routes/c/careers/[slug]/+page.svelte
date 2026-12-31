<script lang="ts">
import { page } from "$app/state";
import SeoHead from "#lib/components/seo-head.svelte";
import BlockRenderer from "#lib/components/media/block-renderer.svelte";
import { submitJobApplication } from "#lib/api/platform.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import { buildJobPostingSchema } from "#lib/seo/schema.js";
import type { PageData } from "./$types";

let { data }: { data: PageData } = $props();

const locale = $derived<"en" | "ar">(getLocale() === "ar" ? "ar" : "en");
const isAr = $derived(locale === "ar");

const loading = false;
const job = $derived(data.job);

let fullName = $state("");
let email = $state("");
let phone = $state("");
let linkedinUrl = $state("");
let portfolioUrl = $state("");
let coverLetter = $state("");
let submitting = $state(false);
let feedback = $state<{ ok: boolean; text: string } | null>(null);

async function handleApply(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  if (!job) return;
  submitting = true;
  feedback = null;
  const res = await submitJobApplication(job.id, {
    full_name: fullName,
    email,
    phone: phone || undefined,
    linkedin_url: linkedinUrl || undefined,
    portfolio_url: portfolioUrl || undefined,
    cover_letter: coverLetter || undefined,
  });
  submitting = false;
  if (res.ok) {
    feedback = {
      ok: true,
      text: isAr
        ? "تم استلام طلبك بنجاح."
        : "Application submitted successfully.",
    };
    fullName = "";
    email = "";
    phone = "";
    linkedinUrl = "";
    portfolioUrl = "";
    coverLetter = "";
  } else {
    feedback = { ok: false, text: res.error || "Submission failed." };
  }
}
</script>

<SeoHead
  title={`${isAr ? job.title_ar : job.title_en} | MULVERSE Careers`}
  description={isAr ? job.summary_ar : job.summary_en}
  path="/c/careers/{page.params.slug}"
  breadcrumbs={[
    { name: isAr ? "الرئيسية" : "Home", path: "/" },
    { name: isAr ? "الوظائف" : "Careers", path: "/c/careers" },
    { name: isAr ? job.title_ar : job.title_en, path: `/c/careers/${job.slug}` },
  ]}
  extraSchemas={[buildJobPostingSchema(job, locale)]}
/>

<div class="mx-auto max-w-4xl px-6 py-28 md:py-36" dir={isAr ? "rtl" : "ltr"}>
  <a href="/c/careers" class="font-mono text-xs uppercase tracking-wider opacity-60 hover:opacity-100">
    {isAr ? "→ العودة إلى الوظائف" : "← All Open Roles"}
  </a>

  {#if loading}
    <p class="mt-8 text-sm opacity-60">{isAr ? "جاري التحميل..." : "Loading role..."}</p>
  {:else if !job}
    <div class="mt-8 space-y-3">
      <h1 class="text-2xl font-semibold">{isAr ? "الوظيفة غير موجودة" : "Position not found"}</h1>
      <a href="/c/careers" class="underline underline-offset-4">
        {isAr ? "عرض الوظائف المتاحة" : "View open positions"}
      </a>
    </div>
  {:else}
    <header class="mt-6 border-b border-current/15 pb-8">
      <div class="font-mono text-xs uppercase opacity-65">
        {job.work_mode} · {job.employment_type} · {isAr ? job.location_ar : job.location_en}
      </div>
      <h1 class="mt-3 text-3xl font-semibold tracking-tight md:text-5xl">
        {isAr ? job.title_ar : job.title_en}
      </h1>
      <p class="mt-4 text-base opacity-75">{isAr ? job.summary_ar : job.summary_en}</p>
    </header>

    <div class="grid grid-cols-1 gap-10 py-10 md:grid-cols-[1.2fr_1fr]">
      <div class="space-y-6">
        <BlockRenderer
          bodyJson={isAr ? job.description_json_ar || job.description_json_en : job.description_json_en}
          dir={isAr ? "rtl" : "ltr"}
        />
        {#if job.requirements_en || job.requirements_ar}
          <div class="rounded-xl border border-current/15 p-5">
            <h2 class="font-mono text-xs uppercase opacity-65 mb-2">
              {isAr ? "المتطلبات" : "Requirements"}
            </h2>
            <p class="text-sm leading-relaxed opacity-80">
              {isAr ? job.requirements_ar || job.requirements_en : job.requirements_en}
            </p>
          </div>
        {/if}
      </div>

      <form onsubmit={handleApply} class="rounded-xl border border-current/15 p-6 flex flex-col gap-3 h-fit">
        <h2 class="text-lg font-semibold">{isAr ? "التقديم على الوظيفة" : "Apply for this role"}</h2>
        <input
          class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
          placeholder={isAr ? "الاسم الكامل *" : "Full Name *"}
          bind:value={fullName}
          required
        />
        <input
          type="email"
          class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
          placeholder={isAr ? "البريد الإلكتروني *" : "Email *"}
          bind:value={email}
          required
        />
        <input
          class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
          placeholder={isAr ? "رقم الهاتف" : "Phone"}
          bind:value={phone}
        />
        <input
          class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
          placeholder="LinkedIn URL"
          dir="ltr"
          bind:value={linkedinUrl}
        />
        <input
          class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
          placeholder="Portfolio / GitHub URL"
          dir="ltr"
          bind:value={portfolioUrl}
        />
        <textarea
          rows={3}
          class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
          placeholder={isAr ? "نبذة عن خبرتك..." : "Cover note..."}
          bind:value={coverLetter}
        ></textarea>
        {#if feedback}
          <p class="text-xs {feedback.ok ? 'text-emerald-500' : 'text-red-500'}">{feedback.text}</p>
        {/if}
        <button
          type="submit"
          disabled={submitting}
          class="mt-1 rounded-full border border-current px-5 py-2.5 text-sm font-medium transition hover:bg-current/10 disabled:opacity-50"
        >
          {submitting ? (isAr ? "جاري الإرسال..." : "Submitting...") : (isAr ? "إرسال الطلب" : "Submit Application")}
        </button>
      </form>
    </div>
  {/if}
</div>
