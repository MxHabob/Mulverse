<script lang="ts">
import type { EditorialPostSummary } from "@mulverse/sdk";
import { prefersReducedMotion } from "@mulverse/ui";
import { getContext, onMount } from "svelte";
import BlurImage from "#lib/components/blur-image.svelte";
import Footer from "#lib/components/footer.svelte";
import YggdrasilCanvas from "#lib/components/yggdrasil-tree/yggdrasil-canvas.svelte";
import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";
import { m } from "#lib/paraglide/messages.js";
import { attachSmoothScroll } from "#lib/smooth-scroll";
import type { PageData } from "./$types";

let { data }: { data: PageData } = $props();
const labs = getContext<LabsContext>(LABS_CONTEXT);

let scroller: HTMLElement | undefined;
let scrollContent: HTMLElement | undefined;
let pointerX = $state(0);
let pointerY = $state(0);
let scrollProgress = $state(0);

let activeProduct = $state("");
let searchQuery = $state("");
let sortOrder = $state<"newest" | "oldest">("newest");
let viewMode = $state<"grid" | "list">("grid");
let searchOpen = $state(false);

const labels = $derived.by(() => {
  labs.locale.current;
  return {
    seoTitle: m.lab_research_seo_title(),
    eyebrow: m.lab_research_eyebrow(),
    title: m.lab_research_title(),
    empty: m.lab_research_empty(),
    all: m.newsroom_all(),
    search: m.newsroom_search_button(),
    searchPlaceholder: m.newsroom_search_placeholder(),
    searchAria: m.newsroom_search_aria(),
    clearSearch: m.newsroom_search_clear(),
    newest: m.newsroom_sort_newest(),
    oldest: m.newsroom_sort_oldest(),
    gridView: m.newsroom_view_grid(),
    listView: m.newsroom_view_list(),
    noMatches: m.newsroom_no_matches(),
    resetFilters: m.newsroom_reset_filters(),
    openExhibit: m.lab_research_open_exhibit(),
    readPaper: m.lab_research_read_paper(),
  };
});

function pickLocalized(arVal: string | null | undefined, enVal: string | null | undefined): string {
  return labs.locale.current === "ar" ? (arVal || enVal || "") : (enVal || arVal || "");
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(
    labs.locale.current === "ar" ? "ar-SA" : "en-US",
    { year: "numeric", month: "short", day: "numeric" },
  );
}

const productFilters = $derived.by(() => {
  const seen = new Set<string>();
  for (const paper of data.papers) {
    if (paper.product_slug) seen.add(paper.product_slug);
  }
  return Array.from(seen);
});

const filteredPapers = $derived.by<EditorialPostSummary[]>(() => {
  const q = searchQuery.trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const list = data.papers.filter((paper) => {
    if (activeProduct && paper.product_slug !== activeProduct) return false;
    if (tokens.length > 0) {
      const hay = `${paper.title_en} ${paper.title_ar} ${paper.excerpt_en ?? ""} ${paper.excerpt_ar ?? ""} ${paper.product_slug ?? ""}`.toLowerCase();
      if (!tokens.every((t) => hay.includes(t))) return false;
    }
    return true;
  });
  if (sortOrder === "oldest") {
    return [...list].reverse();
  }
  return list;
});

const featuredPaper = $derived(filteredPapers[0] ?? null);
const secondaryPaper = $derived(filteredPapers[1] ?? null);
const restPapers = $derived(filteredPapers.slice(2));

onMount(() => {
  if (!scroller || !scrollContent) return;
  return attachSmoothScroll(scroller, scrollContent, (scrollTop, limit) => {
    scrollProgress =
      limit > 0 ? Math.min(Math.max(scrollTop / limit, 0), 1) : 0;
  });
});

function handlePointerMove(event: PointerEvent): void {
  if (event.pointerType === "touch" || prefersReducedMotion() || !scroller) {
    return;
  }
  const rect = scroller.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  pointerX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
}

function resetPointer(): void {
  pointerX = 0;
  pointerY = 0;
}
</script>

<svelte:head>
  <title>{labels.seoTitle}</title>
</svelte:head>

<main
  bind:this={scroller}
  onpointermove={handlePointerMove}
  onpointerleave={resetPointer}
  class="fixed inset-0 z-[1] overflow-x-hidden overflow-y-auto overscroll-y-none [-webkit-overflow-scrolling:touch] scrollbar-none bg-background font-sans text-foreground"
>
  <YggdrasilCanvas
    class="fixed inset-0 z-0 opacity-75"
    mode="branch"
    theme={labs.theme.resolved}
    {pointerX}
    {pointerY}
    {scrollProgress}
  />

  <div
    bind:this={scrollContent}
    class="relative z-10 flex min-h-screen w-full flex-col justify-between"
    dir={labs.locale.current === "ar" ? "rtl" : "ltr"}
  >
    <div class="mx-auto w-full max-w-[90rem] px-4 pb-20 pt-28 sm:px-6 lg:px-12">
      <header class="pb-8">
        <p class="font-mono text-xs uppercase tracking-widest text-foreground/55">
          {labels.eyebrow}
        </p>
        <h1 class="mt-3 text-4xl font-medium tracking-tight sm:text-5xl md:text-6xl">
          {labels.title}
        </h1>
      </header>

      {#if data.papers.length === 0}
        <div class="py-24 text-center text-sm text-foreground/60">
          {labels.empty}
        </div>
      {:else}
        <!-- OpenAI-style Horizontal Tabs & Controls -->
        <div class="flex flex-col gap-3 border-b border-foreground/10 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex items-center gap-5 overflow-x-auto whitespace-nowrap pb-1 text-sm sm:pb-0">
            <button
              type="button"
              onclick={() => (activeProduct = "")}
              class="transition {activeProduct === ''
                ? 'font-medium opacity-100'
                : 'opacity-50 hover:opacity-100'}"
            >
              {labels.all}
            </button>
            {#each productFilters as slug (slug)}
              <button
                type="button"
                onclick={() => (activeProduct = slug)}
                class="font-mono text-xs uppercase transition {activeProduct === slug
                  ? 'font-medium opacity-100'
                  : 'opacity-50 hover:opacity-100'}"
              >
                {slug}
              </button>
            {/each}
          </div>

          <div class="flex w-full items-center justify-between gap-3 text-xs sm:w-auto sm:justify-end sm:gap-4">
            {#if searchOpen || searchQuery.trim()}
              <form
                class="flex min-w-0 flex-1 items-center gap-1.5 border-b border-foreground/25 py-1 focus-within:border-foreground sm:w-56 sm:flex-none"
                onsubmit={(e) => e.preventDefault()}
              >
                <input
                  type="search"
                  bind:value={searchQuery}
                  onkeydown={(e) => {
                    if (e.key === "Escape") {
                      searchQuery = "";
                      searchOpen = false;
                    }
                  }}
                  placeholder={labels.searchPlaceholder}
                  class="min-w-0 flex-1 bg-transparent text-xs outline-none"
                  aria-label={labels.searchAria}
                />
                {#if searchQuery}
                  <button
                    type="button"
                    onclick={() => (searchQuery = "")}
                    class="opacity-55 transition hover:opacity-100"
                    aria-label={labels.clearSearch}
                  >
                    ×
                  </button>
                {/if}
              </form>
            {/if}
            <button
              type="button"
              onclick={() => (searchOpen = !searchOpen)}
              class="transition {searchOpen || searchQuery.trim() ? 'font-medium opacity-100' : 'opacity-60 hover:opacity-100'}"
              aria-label={labels.searchAria}
            >
              {labels.search}
            </button>
            <button
              type="button"
              onclick={() => (sortOrder = sortOrder === "newest" ? "oldest" : "newest")}
              class="opacity-60 transition hover:opacity-100"
            >
              {sortOrder === "newest" ? `${labels.newest} ⌄` : `${labels.oldest} ⌃`}
            </button>
            <div class="flex items-center gap-1.5 opacity-65">
              <button
                type="button"
                onclick={() => (viewMode = "grid")}
                class="p-1 transition {viewMode === 'grid' ? 'opacity-100' : 'opacity-45 hover:opacity-100'}"
                aria-label={labels.gridView}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                  <rect x="1" y="1" width="5" height="5" rx="1" />
                  <rect x="8" y="1" width="5" height="5" rx="1" />
                  <rect x="1" y="8" width="5" height="5" rx="1" />
                  <rect x="8" y="8" width="5" height="5" rx="1" />
                </svg>
              </button>
              <button
                type="button"
                onclick={() => (viewMode = "list")}
                class="p-1 transition {viewMode === 'list' ? 'opacity-100' : 'opacity-45 hover:opacity-100'}"
                aria-label={labels.listView}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                  <rect x="1" y="2" width="12" height="2" rx="0.5" />
                  <rect x="1" y="6" width="12" height="2" rx="0.5" />
                  <rect x="1" y="10" width="12" height="2" rx="0.5" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {#if filteredPapers.length === 0}
          <div class="py-20 text-center text-sm text-foreground/60 space-y-3">
            <p>{labels.noMatches}</p>
            <button
              type="button"
              onclick={() => {
                activeProduct = "";
                searchQuery = "";
              }}
              class="text-xs underline underline-offset-4 transition hover:opacity-100"
            >
              {labels.resetFilters}
            </button>
          </div>
        {:else if viewMode === "list"}
          <div class="mt-8 divide-y divide-foreground/10 border-t border-foreground/10">
            {#each filteredPapers as paper (paper.id)}
              <a
                href={paper.product_slug ? `/mv/${paper.product_slug}` : `https://www.mulverse.com/m/${paper.slug}`}
                target={paper.product_slug ? undefined : "_blank"}
                rel={paper.product_slug ? undefined : "noopener noreferrer"}
                class="flex flex-wrap items-baseline justify-between gap-4 py-5 transition hover:opacity-75"
              >
                <h2 class="text-lg font-medium tracking-tight">
                  {pickLocalized(paper.title_ar, paper.title_en)}
                </h2>
                <div class="flex items-center gap-3 text-xs text-foreground/55">
                  {#if paper.product_slug}
                    <span class="font-mono uppercase">{paper.product_slug}</span>
                  {/if}
                  <span>{formatDate(paper.published_at || paper.created_at)}</span>
                </div>
              </a>
            {/each}
          </div>
        {:else}
          {#if featuredPaper}
            <div class="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              <div class="group {secondaryPaper ? 'lg:col-span-2' : 'lg:col-span-3'}">
                <a
                  href={featuredPaper.product_slug ? `/mv/${featuredPaper.product_slug}` : `https://www.mulverse.com/m/${featuredPaper.slug}`}
                  target={featuredPaper.product_slug ? undefined : "_blank"}
                  rel={featuredPaper.product_slug ? undefined : "noopener noreferrer"}
                  class="block"
                >
                  <div class="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-foreground/[0.04]">
                    {#if featuredPaper.og_image_url}
                      <BlurImage
                        src={featuredPaper.og_image_url}
                        alt={pickLocalized(featuredPaper.title_ar, featuredPaper.title_en)}
                        wrapperClass="h-full w-full"
                        class="h-full w-full object-cover transition duration-300 ease-out group-hover:scale-[1.015] motion-reduce:transition-none"
                        loading="eager"
                        fetchpriority="high"
                      />
                    {:else}
                      <div class="flex h-full w-full flex-col justify-between p-6 md:p-8">
                        <span class="font-mono text-xs uppercase tracking-wider opacity-45">
                          {featuredPaper.product_slug || featuredPaper.post_type}
                        </span>
                        <p class="max-w-xl text-sm leading-relaxed opacity-65 md:text-base">
                          {pickLocalized(featuredPaper.excerpt_ar, featuredPaper.excerpt_en)}
                        </p>
                      </div>
                    {/if}
                  </div>
                  <h2 class="mt-4 text-xl font-medium tracking-tight group-hover:opacity-75">
                    {pickLocalized(featuredPaper.title_ar, featuredPaper.title_en)}
                  </h2>
                </a>
                <div class="mt-2 flex flex-wrap items-center gap-3 text-xs text-foreground/55">
                  <span>{formatDate(featuredPaper.published_at || featuredPaper.created_at)}</span>
                  <span>·</span>
                  <span>{m.research_min_read({ minutes: String(featuredPaper.reading_time_minutes) })}</span>
                  {#if featuredPaper.product_slug}
                    <span>·</span>
                    <a href="/mv/{featuredPaper.product_slug}" class="underline underline-offset-4 hover:text-foreground">
                      {labels.openExhibit}
                    </a>
                  {/if}
                  <span>·</span>
                  <a
                    href="https://www.mulverse.com/m/{featuredPaper.slug}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="underline underline-offset-4 hover:text-foreground"
                  >
                    {labels.readPaper} ↗
                  </a>
                </div>
              </div>

              {#if secondaryPaper}
                <div class="group">
                  <a
                    href={secondaryPaper.product_slug ? `/mv/${secondaryPaper.product_slug}` : `https://www.mulverse.com/m/${secondaryPaper.slug}`}
                    target={secondaryPaper.product_slug ? undefined : "_blank"}
                    rel={secondaryPaper.product_slug ? undefined : "noopener noreferrer"}
                    class="block"
                  >
                    <div class="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-foreground/[0.04]">
                      {#if secondaryPaper.og_image_url}
                        <BlurImage
                          src={secondaryPaper.og_image_url}
                          alt={pickLocalized(secondaryPaper.title_ar, secondaryPaper.title_en)}
                          wrapperClass="h-full w-full"
                          class="h-full w-full object-cover transition duration-300 ease-out group-hover:scale-[1.015] motion-reduce:transition-none"
                          loading="eager"
                          fetchpriority="high"
                        />
                      {:else}
                        <div class="flex h-full w-full flex-col justify-between p-6">
                          <span class="font-mono text-xs uppercase tracking-wider opacity-45">
                            {secondaryPaper.product_slug || secondaryPaper.post_type}
                          </span>
                          <p class="line-clamp-3 text-sm leading-relaxed opacity-65">
                            {pickLocalized(secondaryPaper.excerpt_ar, secondaryPaper.excerpt_en)}
                          </p>
                        </div>
                      {/if}
                    </div>
                    <h3 class="mt-4 text-lg font-medium tracking-tight group-hover:opacity-75">
                      {pickLocalized(secondaryPaper.title_ar, secondaryPaper.title_en)}
                    </h3>
                  </a>
                  <div class="mt-2 flex flex-wrap items-center gap-3 text-xs text-foreground/55">
                    <span>{formatDate(secondaryPaper.published_at || secondaryPaper.created_at)}</span>
                    <span>·</span>
                    <a
                      href="https://www.mulverse.com/m/{secondaryPaper.slug}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="underline underline-offset-4 hover:text-foreground"
                    >
                      {labels.readPaper} ↗
                    </a>
                  </div>
                </div>
              {/if}
            </div>
          {/if}

          {#if restPapers.length > 0}
            <div class="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              {#each restPapers as paper (paper.id)}
                <div class="group">
                  <a
                    href={paper.product_slug ? `/mv/${paper.product_slug}` : `https://www.mulverse.com/m/${paper.slug}`}
                    target={paper.product_slug ? undefined : "_blank"}
                    rel={paper.product_slug ? undefined : "noopener noreferrer"}
                    class="block"
                  >
                    <div class="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-foreground/[0.04]">
                      {#if paper.og_image_url}
                        <BlurImage
                          src={paper.og_image_url}
                          alt={pickLocalized(paper.title_ar, paper.title_en)}
                          wrapperClass="h-full w-full"
                          class="h-full w-full object-cover transition duration-300 ease-out group-hover:scale-[1.015] motion-reduce:transition-none"
                          loading="lazy"
                        />
                      {:else}
                        <div class="flex h-full w-full flex-col justify-between p-6">
                          <span class="font-mono text-xs uppercase tracking-wider opacity-45">
                            {paper.product_slug || paper.post_type}
                          </span>
                          <p class="line-clamp-3 text-sm leading-relaxed opacity-65">
                            {pickLocalized(paper.excerpt_ar, paper.excerpt_en)}
                          </p>
                        </div>
                      {/if}
                    </div>
                    <h3 class="mt-3.5 text-base font-medium tracking-tight group-hover:opacity-75">
                      {pickLocalized(paper.title_ar, paper.title_en)}
                    </h3>
                  </a>
                  <div class="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-foreground/55">
                    <span>{formatDate(paper.published_at || paper.created_at)}</span>
                    <span>·</span>
                    <a
                      href="https://www.mulverse.com/m/{paper.slug}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="underline underline-offset-4 hover:text-foreground"
                    >
                      {labels.readPaper} ↗
                    </a>
                  </div>
                </div>
              {/each}
            </div>
          {/if}
        {/if}
      {/if}
    </div>

    <Footer />
  </div>
</main>
