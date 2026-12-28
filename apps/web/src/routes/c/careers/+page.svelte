<script lang="ts">
import { onMount } from "svelte";
import type { JobPosting } from "@mulverse/sdk";
import SeoHead from "#lib/components/seo-head.svelte";
import { getPublicJobs, submitJobApplication } from "#lib/api/platform.js";
import { getLocale } from "#lib/paraglide/runtime.js";

const locale = $derived(getLocale());
const isAr = $derived(locale === "ar");

let jobs = $state<JobPosting[]>([]);
let loading = $state(true);
let workModeFilter = $state("all");
let selectedJob = $state<JobPosting | null>(null);

let fullName = $state("");
let email = $state("");
let phone = $state("");
let linkedinUrl = $state("");
let portfolioUrl = $state("");
let coverLetter = $state("");
let submitting = $state(false);
let submitMessage = $state<{ ok: boolean; text: string } | null>(null);

onMount(async () => {
  jobs = await getPublicJobs();
  loading = false;
});

const filteredJobs = $derived(
  jobs.filter(
    (j) => workModeFilter === "all" || j.work_mode === workModeFilter,
  ),
);

async function handleApply(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  if (!selectedJob) return;
  submitting = true;
  submitMessage = null;
  const result = await submitJobApplication(selectedJob.id, {
    full_name: fullName,
    email,
    phone: phone || undefined,
    linkedin_url: linkedinUrl || undefined,
    portfolio_url: portfolioUrl || undefined,
    cover_letter: coverLetter || undefined,
  });
  submitting = false;
  if (result.ok) {
    submitMessage = {
      ok: true,
      text: isAr
        ? "تم استلام طلبك بنجاح. سيتواصل معك فريق المواهب قريباً."
        : "Application received. Our talent team will review and reach out shortly.",
    };
    fullName = "";
    email = "";
    phone = "";
    linkedinUrl = "";
    portfolioUrl = "";
    coverLetter = "";
  } else {
    submitMessage = {
      ok: false,
      text:
        result.error ||
        (isAr ? "تعذر إرسال الطلب." : "Could not submit application."),
    };
  }
}
</script>

<SeoHead
  title={isAr ? "الوظائف | مولفيرس" : "Careers | MULVERSE"}
  description={isAr
    ? "انضم إلى فريق مولفيرس لبناء أنظمة ومنتجات تقنية عالمية."
    : "Join MULVERSE and build high-craft enterprise software, distributed systems, and applied AI."}
  path="/c/careers"
/>

<div class="mx-auto max-w-5xl px-6 py-28 md:py-36" dir={isAr ? "rtl" : "ltr"}>
  <header class="border-b border-current/15 pb-10">
    <p class="font-mono text-xs uppercase tracking-[0.2em] opacity-60">
      {isAr ? "الشركة · الوظائف والمواهب" : "Company · Careers"}
    </p>
    <h1 class="mt-4 text-4xl font-semibold tracking-tight md:text-6xl">
      {isAr ? "ابنِ المستقبل التقني معنا." : "Build what matters next."}
    </h1>
    <p class="mt-4 max-w-2xl text-base leading-relaxed opacity-75">
      {isAr
        ? "نبحث عن مهندسين ومصممين وباحثين يشاركوننا الشغف بالدقة الهندسية والأثر الحقيقي."
        : "We hire engineers, designers, and researchers who care deeply about systems craft and real-world impact."}
    </p>
  </header>

  <div class="mt-8 flex flex-wrap items-center gap-2">
    {#each [
      { value: "all", en: "All Modes", ar: "الكل" },
      { value: "hybrid", en: "Hybrid", ar: "هجين" },
      { value: "remote", en: "Remote", ar: "عن بُعد" },
      { value: "onsite", en: "On-site", ar: "حضوري" },
    ] as opt}
      <button
        type="button"
        onclick={() => (workModeFilter = opt.value)}
        class="rounded-full border px-4 py-1.5 text-xs font-medium transition {workModeFilter === opt.value
          ? 'border-current bg-current/10'
          : 'border-current/20 opacity-70 hover:opacity-100'}"
      >
        {isAr ? opt.ar : opt.en}
      </button>
    {/each}
  </div>

  <div class="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1.2fr_1fr]">
    <div class="flex flex-col gap-4">
      {#if loading}
        <p class="text-sm opacity-60">{isAr ? "جاري تحميل الوظائف..." : "Loading open positions..."}</p>
      {:else if filteredJobs.length === 0}
        <p class="text-sm opacity-60">{isAr ? "لا توجد شواغر مطابقة حالياً." : "No open roles match this filter."}</p>
      {:else}
        {#each filteredJobs as job (job.id)}
          <button
            type="button"
            onclick={() => {
              selectedJob = job;
              submitMessage = null;
            }}
            class="text-start rounded-xl border p-5 transition {selectedJob?.id === job.id
              ? 'border-current bg-current/5'
              : 'border-current/15 hover:border-current/40'}"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-xs uppercase opacity-60">{job.work_mode} · {job.employment_type}</span>
              <span class="font-mono text-xs opacity-60">{isAr ? job.location_ar : job.location_en}</span>
            </div>
            <h2 class="mt-2 text-lg font-semibold">{isAr ? job.title_ar : job.title_en}</h2>
            <p class="mt-2 text-sm opacity-75">{isAr ? job.summary_ar : job.summary_en}</p>
          </button>
        {/each}
      {/if}
    </div>

    <aside class="rounded-xl border border-current/15 p-6 h-fit">
      {#if selectedJob}
        <div class="flex items-start justify-between gap-2">
          <h3 class="text-lg font-semibold">{isAr ? selectedJob.title_ar : selectedJob.title_en}</h3>
          <a
            href="/c/careers/{selectedJob.slug}"
            class="shrink-0 font-mono text-[11px] underline underline-offset-4 opacity-70 hover:opacity-100"
          >
            {isAr ? "صفحة الوظيفة" : "Permalink →"}
          </a>
        </div>
        {#if selectedJob.requirements_en || selectedJob.requirements_ar}
          <p class="mt-2 text-xs leading-relaxed opacity-70">
            {isAr ? selectedJob.requirements_ar || selectedJob.requirements_en : selectedJob.requirements_en}
          </p>
        {/if}

        <form onsubmit={handleApply} class="mt-5 flex flex-col gap-3">
          <input
            class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
            placeholder={isAr ? "الاسم الكامل *" : "Full Name *"}
            bind:value={fullName}
            required
          />
          <input
            type="email"
            class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
            placeholder={isAr ? "البريد الإلكتروني *" : "Email Address *"}
            bind:value={email}
            required
          />
          <input
            class="rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm"
            placeholder={isAr ? "رقم الهاتف" : "Phone (Optional)"}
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
            placeholder={isAr ? "نبذة مختصرة عن خبرتك..." : "Short note about your work..."}
            bind:value={coverLetter}
          ></textarea>
          {#if submitMessage}
            <p class="text-xs {submitMessage.ok ? 'text-emerald-500' : 'text-red-500'}">
              {submitMessage.text}
            </p>
          {/if}
          <button
            type="submit"
            disabled={submitting}
            class="mt-1 rounded-full border border-current px-5 py-2.5 text-sm font-medium transition hover:bg-current/10 disabled:opacity-50"
          >
            {submitting
              ? (isAr ? "جاري الإرسال..." : "Submitting...")
              : (isAr ? "إرسال الطلب" : "Submit Application")}
          </button>
        </form>
      {:else}
        <p class="text-sm opacity-70">
          {isAr
            ? "اختر وظيفة من القائمة لعرض المتطلبات والتقديم المباشر."
            : "Select a position from the list to view requirements and apply directly."}
        </p>
      {/if}
    </aside>
  </div>
</div>
