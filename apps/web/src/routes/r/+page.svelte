<script lang="ts">
import { onMount } from "svelte";
import type { EditorialPostSummary } from "@mulverse/sdk";
import SeoHead from "#lib/components/seo-head.svelte";
import { getPublicPostsPaginated } from "#lib/api/platform.js";
import { getLocale } from "#lib/paraglide/runtime.js";

const locale = $derived(getLocale());
const isAr = $derived(locale === "ar");

let loading = $state(true);
let papers = $state<EditorialPostSummary[]>([]);

onMount(async () => {
  const res = await getPublicPostsPaginated({
    page: 1,
    per_page: 24,
    post_type: "research",
  });
  papers = res.items;
  loading = false;
});
</script>

<SeoHead
  title={isAr ? "الأبحاث | مولفيرس" : "Research | MULVERSE"}
  description={isAr
    ? "أبحاث مولفيرس والمنشورات التقنية."
    : "MULVERSE research publications and engineering notes."}
  path="/r"
/>

<div class="mx-auto flex min-h-[100svh] max-w-6xl flex-col px-4 pb-16 pt-24 sm:px-6 sm:pb-24 sm:pt-28 md:pt-32 lg:px-8" dir={isAr ? "rtl" : "ltr"}>
  {#if loading}
    <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {#each [1, 2, 3, 4, 5, 6] as item (item)}
        <div class="space-y-3 rounded-xl bg-current/[0.025] p-6">
          <div class="h-3 w-20 animate-pulse rounded bg-current/10"></div>
          <div class="h-5 w-3/4 animate-pulse rounded bg-current/10"></div>
          <div class="h-3 w-full animate-pulse rounded bg-current/10"></div>
        </div>
      {/each}
    </div>
  {:else if papers.length === 0}
    <div class="flex flex-1 flex-col items-center justify-center gap-5 py-12 text-center">
      <p class="text-sm opacity-60">
        {isAr ? "لا توجد أبحاث منشورة حالياً." : "No research publications yet."}
      </p>
      <a
        href="/m"
        class="inline-flex items-center gap-2 rounded-full border border-current/15 px-5 py-2 text-xs font-medium transition hover:border-current/40 hover:bg-current/[0.04]"
      >
        {isAr ? "استعراض المركز الإعلامي" : "Explore Media Center"}
      </a>
    </div>
  {:else}
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-current/10 pb-6">
      <h1 class="text-3xl font-medium tracking-tight sm:text-4xl md:text-5xl">
        {isAr ? "الأبحاث" : "Research"}
      </h1>
      <a
        href="/m"
        class="inline-flex items-center gap-2 rounded-full border border-current/15 px-4 py-2 text-xs font-medium transition hover:border-current/40 hover:bg-current/[0.04]"
      >
        {isAr ? "المركز الإعلامي ←" : "Media Center →"}
      </a>
    </div>

    <div class="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {#each papers as paper (paper.id)}
        <a
          href="/m/{paper.slug}"
          class="group flex flex-col justify-between rounded-xl bg-current/[0.025] p-6 transition hover:bg-current/[0.055]"
        >
          <div>
            <div class="flex items-center justify-between text-xs opacity-55">
              <span>{paper.post_type}</span>
              <span>{paper.reading_time_minutes} {isAr ? "د" : "min"}</span>
            </div>
            <h2 class="mt-3 text-xl font-medium tracking-tight group-hover:opacity-75">
              {isAr ? paper.title_ar : paper.title_en}
            </h2>
            {#if paper.excerpt_en || paper.excerpt_ar}
              <p class="mt-2.5 text-sm leading-relaxed opacity-65 line-clamp-3">
                {isAr ? paper.excerpt_ar || paper.excerpt_en : paper.excerpt_en}
              </p>
            {/if}
          </div>
        </a>
      {/each}
    </div>
  {/if}
</div>
