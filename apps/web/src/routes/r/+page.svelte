<script lang="ts">
import { onMount } from "svelte";
import type { EditorialPost } from "@mulverse/sdk";
import SeoHead from "#lib/components/seo-head.svelte";
import { getPublicPosts } from "#lib/api/platform.js";
import { getLocale } from "#lib/paraglide/runtime.js";

const locale = $derived(getLocale());
const isAr = $derived(locale === "ar");

let loading = $state(true);
let papers = $state<EditorialPost[]>([]);

const tracks = [
  {
    code: "R-01",
    titleEn: "Applied Bilingual Intelligence",
    titleAr: "الذكاء التطبيقي ثنائي اللغة",
    descEn:
      "Deterministic Arabic-English semantic alignment, curriculum synthesis, and auditable human-in-the-loop workflows.",
    descAr:
      "مواءمة دلالية حتمية بين العربية والإنجليزية وتوليد المناهج والعمليات القابلة للتدقيق البشري.",
  },
  {
    code: "R-02",
    titleEn: "Cryptographic & Sovereign Runtimes",
    titleAr: "الأنظمة التشفيرية والتشغيل السيادي",
    descEn:
      "Ed25519 offline entitlement verification, clock-skew resilience, and zero-trust multi-tenant control planes in Rust.",
    descAr:
      "تحقق محلي للصلاحيات عبر Ed25519، ومقاومة انحراف التوقيت، ونواة تحكم عديمة الثقة بلغة Rust.",
  },
  {
    code: "R-03",
    titleEn: "Spatial & High-Density Interfaces",
    titleAr: "الواجهات المكانية وعالية الكثافة",
    descEn:
      "WebGL volumetric rendering, fluid motion physics, and precision typographic systems for complex operational tools.",
    descAr:
      "تصيير ثلاثي الأبعاد عبر الويب وفيزياء حركة سلسة وأنظمة طباعية دقيقة للأدوات المؤسسية.",
  },
];

onMount(async () => {
  const all = await getPublicPosts();
  papers = all.filter(
    (p) => p.post_type === "research" || p.post_type === "engineering",
  );
  loading = false;
});
</script>

<SeoHead
  title={isAr ? "الأبحاث والابتكار | مولفيرس" : "Research & Innovation | MULVERSE"}
  description={isAr
    ? "أبحاث مولفيرس في الذكاء الاصطناعي التطبيقي، الأنظمة الموزعة، والتشفير."
    : "MULVERSE Research explores applied bilingual AI, sovereign cryptographic runtimes, and high-craft systems engineering."}
  path="/r"
/>

<div class="mx-auto max-w-6xl px-6 py-28 md:py-36" dir={isAr ? "rtl" : "ltr"}>
  <header class="border-b border-current/15 pb-12">
    <p class="font-mono text-xs uppercase tracking-[0.2em] opacity-60">
      {isAr ? "مولفيرس · الأبحاث" : "MULVERSE · Research"}
    </p>
    <h1 class="mt-4 text-4xl font-semibold tracking-tight md:text-6xl">
      {isAr
        ? "أبحاث عملية لأنظمة موثوقة."
        : "Advancing reliable intelligence and systems engineering."}
    </h1>
    <p class="mt-5 max-w-3xl text-lg leading-relaxed opacity-75">
      {isAr
        ? "تركّز أبحاثنا على تحويل الابتكار التقني إلى بنية برمجية حتمية وآمنة وقابلة للتدقيق في المؤسسات."
        : "Our research bridges frontier engineering and real-world institutional reliability—where every model output and system state is verifiable."}
    </p>
  </header>

  <section class="grid grid-cols-1 gap-6 py-14 md:grid-cols-3">
    {#each tracks as track (track.code)}
      <div class="rounded-xl border border-current/15 p-6">
        <span class="font-mono text-xs opacity-50">{track.code}</span>
        <h2 class="mt-3 text-xl font-semibold tracking-tight">
          {isAr ? track.titleAr : track.titleEn}
        </h2>
        <p class="mt-3 text-sm leading-relaxed opacity-75">
          {isAr ? track.descAr : track.descEn}
        </p>
      </div>
    {/each}
  </section>

  <section class="border-t border-current/15 pt-12">
    <div class="flex items-center justify-between gap-4">
      <h2 class="text-2xl font-semibold tracking-tight">
        {isAr ? "أحدث الأوراق والمقالات البحثية" : "Latest Research & Engineering"}
      </h2>
      <a href="/m" class="font-mono text-xs underline underline-offset-4 opacity-75 hover:opacity-100">
        {isAr ? "عرض كل المركز الإعلامي ←" : "All Media Center →"}
      </a>
    </div>

    {#if loading}
      <p class="mt-6 text-sm opacity-60">{isAr ? "جاري التحميل..." : "Loading publications..."}</p>
    {:else}
      <div class="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        {#each papers as paper (paper.id)}
          <a
            href="/m/{paper.slug}"
            class="rounded-xl border border-current/15 p-6 transition hover:border-current/45"
          >
            <div class="flex items-center justify-between font-mono text-xs uppercase opacity-60">
              <span>{paper.post_type}</span>
              <span>{paper.reading_time_minutes} {isAr ? "د" : "min"}</span>
            </div>
            <h3 class="mt-3 text-xl font-semibold tracking-tight">
              {isAr ? paper.title_ar : paper.title_en}
            </h3>
            {#if paper.excerpt_en || paper.excerpt_ar}
              <p class="mt-2.5 text-sm leading-relaxed opacity-75">
                {isAr ? paper.excerpt_ar || paper.excerpt_en : paper.excerpt_en}
              </p>
            {/if}
          </a>
        {/each}
      </div>
    {/if}
  </section>
</div>
