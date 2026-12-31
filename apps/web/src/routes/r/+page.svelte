<script lang="ts">
import BlurMedia from "#lib/components/portfolio/blur-media.svelte";
import SeoHead from "#lib/components/seo-head.svelte";
import { isVideoMediaUrl } from "#lib/api/platform.js";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import type { PageData } from "./$types";

let { data }: { data: PageData } = $props();

const locale = $derived(getLocale());
const isAr = $derived(locale === "ar");
const papers = $derived(data.papers);
</script>

<SeoHead
  title={m.research_seo_title()}
  description={m.research_seo_description()}
  path="/r"
  pageType="CollectionPage"
  breadcrumbs={[
    { name: isAr ? "الرئيسية" : "Home", path: "/" },
    { name: m.research_title(), path: "/r" },
  ]}
/>

<div class="mx-auto flex min-h-[100svh] w-full max-w-[90rem] flex-col px-4 pb-16 pt-24 sm:px-6 sm:pb-24 sm:pt-28 md:pt-32 lg:px-10 xl:px-14" dir={isAr ? "rtl" : "ltr"}>
  {#if papers.length === 0}
    <div class="flex flex-1 flex-col items-center justify-center gap-5 py-12 text-center">
      <p class="text-sm opacity-60">
        {m.research_empty()}
      </p>
      <a
        href="/m"
        class="inline-flex items-center gap-2 rounded-full border border-current/15 px-5 py-2 text-xs font-medium transition hover:border-current/40 hover:bg-current/[0.04]"
      >
        {m.research_explore_newsroom()}
      </a>
    </div>
  {:else}
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-current/10 pb-6">
      <h1 class="text-3xl font-medium tracking-tight sm:text-4xl md:text-5xl">
        {m.research_title()}
      </h1>
      <a
        href="/m"
        class="inline-flex items-center gap-2 rounded-full border border-current/15 px-4 py-2 text-xs font-medium transition hover:border-current/40 hover:bg-current/[0.04]"
      >
        {m.research_newsroom_link()}
      </a>
    </div>

    <div class="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
      {#each papers as paper, idx (paper.id)}
        <a
          href="/m/{paper.slug}"
          class="group flex flex-col justify-between overflow-hidden rounded-xl bg-current/[0.025] transition hover:bg-current/[0.055]"
        >
          {#if paper.og_image_url}
            <div class="aspect-[16/10] w-full overflow-hidden bg-current/[0.04]">
              <div class="h-full w-full transition duration-300 ease-out group-hover:scale-[1.015] motion-reduce:transition-none">
                <BlurMedia
                  type={isVideoMediaUrl(paper.og_image_url) ? "video" : "image"}
                  src={paper.og_image_url}
                  alt={isAr ? paper.title_ar : paper.title_en}
                  loading={idx < 3 ? "eager" : "lazy"}
                  fetchpriority={idx === 0 ? "high" : "auto"}
                />
              </div>
            </div>
          {/if}
          <div class="p-6">
            <div class="flex items-center justify-between text-xs opacity-55">
              <span>{paper.post_type}</span>
              <span>{m.research_min_read({ minutes: String(paper.reading_time_minutes) })}</span>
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
