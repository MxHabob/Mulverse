<script lang="ts">
import { replaceState } from "$app/navigation";
import { page as appPage } from "$app/state";
import type { EditorialPostSummary, MediaCategory } from "@mulverse/sdk";
import BlurMedia from "#lib/components/portfolio/blur-media.svelte";
import SeoHead from "#lib/components/seo-head.svelte";
import { getPublicPostsPaginated, isVideoMediaUrl } from "#lib/api/platform.js";
import { scrollToSection } from "#lib/motion/scroll-manager.js";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import type { PageData } from "./$types";

let { data }: { data: PageData } = $props();

const locale = $derived(getLocale());
const isAr = $derived(locale === "ar");

let initialLoading = $state(false);
let loading = $state(false);
const categories = $derived<MediaCategory[]>(data.categories);
let customPosts = $state<EditorialPostSummary[] | null>(null);
let customTotal = $state<number | null>(null);
let customPage = $state<number | null>(null);
let customTotalPages = $state<number | null>(null);
let customHasNext = $state<boolean | null>(null);

const posts = $derived(customPosts ?? data.firstPage.items);
const total = $derived(customTotal ?? data.firstPage.total);
const page = $derived(customPage ?? data.firstPage.page);
const totalPages = $derived(customTotalPages ?? data.firstPage.total_pages);
const hasNext = $derived(customHasNext ?? data.firstPage.has_next);
const PER_PAGE = 12;

let customCategory = $state<string | null>(null);
let customSearchQuery = $state<string | null>(null);
let customSortOrder = $state<"newest" | "oldest" | null>(null);
const activeCategory = $derived(
  customCategory ?? data.initialFilters.category,
);
let searchQuery = $derived(customSearchQuery ?? data.initialFilters.q);
const sortOrder = $derived(customSortOrder ?? data.initialFilters.sort);
let viewMode = $state<"grid" | "list">("grid");
let customSearchOpen = $state<boolean | null>(null);
const searchOpen = $derived(
  customSearchOpen ?? Boolean(data.initialFilters.q),
);
let searchTimer: ReturnType<typeof setTimeout> | null = null;

function buildNewsroomUrl(overrides?: {
  category?: string;
  q?: string;
  sort?: "newest" | "oldest";
  page?: number;
}): string {
  const nextCategory = overrides?.category ?? activeCategory;
  const nextQ = (overrides?.q ?? searchQuery).trim();
  const nextSort = overrides?.sort ?? sortOrder;
  const nextPage = overrides?.page ?? page;
  const qs = new URLSearchParams();
  if (nextCategory) qs.set("category", nextCategory);
  if (nextQ) qs.set("q", nextQ);
  if (nextSort === "oldest") qs.set("sort", "oldest");
  if (nextPage > 1) qs.set("page", String(nextPage));
  const query = qs.toString();
  return query ? `/m?${query}` : "/m";
}

function syncUrlReplaceState(nextPage = page): void {
  if (typeof window === "undefined") return;
  const target = buildNewsroomUrl({ page: nextPage });
  if (appPage.url.pathname + appPage.url.search !== target) {
    replaceState(target, {});
  }
}

async function fetchPage(nextPage = page): Promise<void> {
  syncUrlReplaceState(nextPage);
  loading = true;
  const res = await getPublicPostsPaginated({
    page: nextPage,
    per_page: PER_PAGE,
    category: activeCategory || undefined,
    search: searchQuery.trim() || undefined,
    sort: sortOrder,
  });
  customPosts = res.items;
  customTotal = res.total;
  customPage = res.page;
  customTotalPages = res.total_pages;
  customHasNext = res.has_next;
  loading = false;
}

function selectCategory(slug: string): void {
  if (activeCategory === slug) return;
  customCategory = slug;
  customPage = 1;
  void fetchPage(1);
}

function toggleSort(): void {
  customSortOrder = sortOrder === "newest" ? "oldest" : "newest";
  customPage = 1;
  void fetchPage(1);
}

function handleSearchInput(): void {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    customPage = 1;
    void fetchPage(1);
  }, 240);
}

function submitSearchNow(): void {
  if (searchTimer) clearTimeout(searchTimer);
  customPage = 1;
  void fetchPage(1);
}

function clearSearch(): void {
  if (searchTimer) clearTimeout(searchTimer);
  customSearchQuery = "";
  customPage = 1;
  void fetchPage(1);
}

function clearAllFilters(): void {
  if (searchTimer) clearTimeout(searchTimer);
  customCategory = "";
  customSearchQuery = "";
  customPage = 1;
  void fetchPage(1);
}

function goToPage(target: number): void {
  if (
    target < 1 ||
    (totalPages > 0 && target > totalPages) ||
    target === page
  ) {
    return;
  }
  void fetchPage(target);
  scrollToSection(0);
}

const categoryMap = $derived(new Map(categories.map((c) => [c.id, c])));
const uniquePosts = $derived.by(() => {
  const seen = new Set<string>();
  return posts.filter((p) => {
    if (!p?.id || seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
});
const visibleCategories = $derived.by(() => {
  const seen = new Set<string>();
  return categories.filter((cat) => {
    if (!cat?.id || seen.has(cat.id)) return false;
    if (!uniquePosts.some((p) => p.category_id === cat.id)) return false;
    seen.add(cat.id);
    return true;
  });
});
const hasAnyContent = $derived(
  total > 0 || Boolean(activeCategory) || Boolean(searchQuery.trim()),
);

const featuredPost = $derived(
  page === 1
    ? (uniquePosts.find((p) => p.featured) ?? uniquePosts[0] ?? null)
    : null,
);
const gridPosts = $derived(
  featuredPost
    ? uniquePosts.filter((p) => p.id !== featuredPost.id)
    : uniquePosts,
);
const secondaryPost = $derived(featuredPost ? (gridPosts[0] ?? null) : null);
const restPosts = $derived(featuredPost ? gridPosts.slice(1) : gridPosts);

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(isAr ? "ar-SA" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
</script>

<SeoHead
  title={m.newsroom_seo_title()}
  description={m.newsroom_seo_description()}
  path="/m"
/>

<div class="mx-auto flex min-h-[100svh] w-full max-w-[90rem] flex-col px-4 pb-16 pt-24 sm:px-6 sm:pb-24 sm:pt-28 md:pt-32 lg:px-10 xl:px-14" dir={isAr ? "rtl" : "ltr"}>
  {#if hasAnyContent}
    <header>
      <h1 class="text-3xl font-medium tracking-tight sm:text-4xl md:text-5xl">
        {m.newsroom_title()}
      </h1>
    </header>
  {/if}

  {#if initialLoading}
    <!-- Skeleton loading state -->
    <div class="flex items-center justify-between gap-4">
      <div class="flex gap-5">
        <div class="h-4 w-12 animate-pulse rounded bg-current/10"></div>
        <div class="h-4 w-20 animate-pulse rounded bg-current/10"></div>
        <div class="h-4 w-24 animate-pulse rounded bg-current/10"></div>
      </div>
      <div class="h-4 w-28 animate-pulse rounded bg-current/10"></div>
    </div>
    <div class="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div class="lg:col-span-2 space-y-3">
        <div class="aspect-[16/10] w-full animate-pulse rounded-xl bg-current/[0.06]"></div>
        <div class="h-5 w-2/3 animate-pulse rounded bg-current/10"></div>
        <div class="h-3 w-1/3 animate-pulse rounded bg-current/10"></div>
      </div>
      <div class="space-y-3">
        <div class="aspect-[4/3] w-full animate-pulse rounded-xl bg-current/[0.06]"></div>
        <div class="h-5 w-3/4 animate-pulse rounded bg-current/10"></div>
        <div class="h-3 w-1/3 animate-pulse rounded bg-current/10"></div>
      </div>
    </div>
  {:else if !hasAnyContent}
    <div class="flex flex-1 items-center justify-center py-12 text-center text-sm opacity-55">
      {m.newsroom_empty()}
    </div>
  {:else}
    <!-- Filter & Controls Bar -->
    <div class="mt-6 flex flex-col gap-3 border-b border-current/10 pb-3 sm:mt-8 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-4 overflow-x-auto whitespace-nowrap pb-1 text-sm sm:gap-6 sm:pb-0">
        <a
          href={buildNewsroomUrl({ category: "", page: 1 })}
          data-sveltekit-replacestate
          data-sveltekit-noscroll
          onclick={(e) => {
            e.preventDefault();
            selectCategory("");
          }}
          class="transition {activeCategory === ''
            ? 'font-medium opacity-100'
            : 'opacity-50 hover:opacity-100'}"
        >
          {m.newsroom_all()}
        </a>
        {#each visibleCategories as cat (cat.id)}
          <a
            href={buildNewsroomUrl({ category: cat.slug, page: 1 })}
            data-sveltekit-replacestate
            data-sveltekit-noscroll
            onclick={(e) => {
              e.preventDefault();
              selectCategory(cat.slug);
            }}
            class="transition {activeCategory === cat.slug
              ? 'font-medium opacity-100'
              : 'opacity-50 hover:opacity-100'}"
          >
            {isAr ? cat.name_ar : cat.name_en}
          </a>
        {/each}
      </div>

      <div class="flex w-full items-center justify-between gap-3 text-xs sm:w-auto sm:justify-end sm:gap-4">
        {#if searchOpen || searchQuery.trim()}
          <form
            class="flex min-w-0 flex-1 items-center gap-1.5 border-b border-current/25 py-1 focus-within:border-current sm:w-56 sm:flex-none"
            onsubmit={(e) => {
              e.preventDefault();
              submitSearchNow();
            }}
          >
            <input
              type="search"
              value={searchQuery}
              oninput={(e) => {
                customSearchQuery = (e.currentTarget as HTMLInputElement).value;
                handleSearchInput();
              }}
              onkeydown={(e) => {
                if (e.key === "Escape") {
                  clearSearch();
                  customSearchOpen = false;
                }
              }}
              placeholder={m.newsroom_search_placeholder()}
              class="min-w-0 flex-1 bg-transparent text-xs outline-none"
              aria-label={m.newsroom_search_aria()}
            />
            {#if searchQuery}
              <button
                type="button"
                onclick={clearSearch}
                class="opacity-55 transition hover:opacity-100"
                aria-label={m.newsroom_search_clear()}
              >
                ×
              </button>
            {/if}
          </form>
        {/if}
        <button
          type="button"
          onclick={() => (customSearchOpen = !searchOpen)}
          class="transition {searchOpen || searchQuery.trim() ? 'font-medium opacity-100' : 'opacity-60 hover:opacity-100'}"
          aria-label={m.newsroom_search_aria()}
        >
          {m.newsroom_search_button()}
        </button>
        <button
          type="button"
          onclick={toggleSort}
          class="opacity-60 transition hover:opacity-100"
        >
          {sortOrder === "newest" ? `${m.newsroom_sort_newest()} ⌄` : `${m.newsroom_sort_oldest()} ⌃`}
        </button>
        <div class="flex items-center gap-1.5 opacity-65">
          <button
            type="button"
            onclick={() => (viewMode = "grid")}
            class="p-1 transition {viewMode === 'grid' ? 'opacity-100' : 'opacity-45 hover:opacity-100'}"
            aria-label={m.newsroom_view_grid()}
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
            aria-label={m.newsroom_view_list()}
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

    {#if searchQuery.trim() || activeCategory}
      <div class="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs opacity-65">
        <span>
          {total === 0
            ? m.newsroom_no_matches()
            : total === 1
              ? m.newsroom_results_single()
              : m.newsroom_results_count({ count: String(total) })}
          {#if searchQuery.trim()}
            · “{searchQuery.trim()}”
          {/if}
        </span>
        <button
          type="button"
          onclick={clearAllFilters}
          class="underline underline-offset-4 transition hover:opacity-100"
        >
          {m.newsroom_reset_filters()}
        </button>
      </div>
    {/if}

    {#if loading}
      <div class="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {#each [1, 2, 3, 4, 5, 6] as item (item)}
          <div class="space-y-3">
            <div class="aspect-[4/3] w-full animate-pulse rounded-xl bg-current/[0.06]"></div>
            <div class="h-4 w-3/4 animate-pulse rounded bg-current/10"></div>
            <div class="h-3 w-1/3 animate-pulse rounded bg-current/10"></div>
          </div>
        {/each}
      </div>
    {:else if posts.length === 0}
      <div class="py-20 text-center text-sm opacity-55">
        {m.newsroom_no_matches()}
      </div>
    {:else if viewMode === "list"}
      <div class="mt-8 divide-y divide-current/10 border-t border-current/10">
        {#each uniquePosts as post (post.id)}
          {@const cat = categoryMap.get(post.category_id)}
          <a
            href="/m/{post.slug}"
            class="flex flex-wrap items-baseline justify-between gap-4 py-5 transition hover:opacity-75"
          >
            <h2 class="text-lg font-medium tracking-tight">
              {isAr ? post.title_ar : post.title_en}
            </h2>
            <div class="flex items-center gap-3 text-xs opacity-55">
              {#if cat}
                <span>{isAr ? cat.name_ar : cat.name_en}</span>
              {/if}
              <span>{formatDate(post.published_at || post.created_at)}</span>
            </div>
          </a>
        {/each}
      </div>
    {:else}
      {#if featuredPost}
        {@const featCat = categoryMap.get(featuredPost.category_id)}
        <div class="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          <a
            href="/m/{featuredPost.slug}"
            class="group block {secondaryPost ? 'lg:col-span-2' : 'lg:col-span-3'}"
          >
            <div class="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-current/[0.04]">
              {#if featuredPost.og_image_url}
                <div class="h-full w-full transition duration-300 ease-out group-hover:scale-[1.015] motion-reduce:transition-none">
                  <BlurMedia
                    type={isVideoMediaUrl(featuredPost.og_image_url) ? "video" : "image"}
                    src={featuredPost.og_image_url}
                    alt={isAr ? featuredPost.title_ar : featuredPost.title_en}
                    loading="eager"
                    fetchpriority="high"
                  />
                </div>
              {:else}
                <div class="flex h-full w-full flex-col justify-between p-6 md:p-8">
                  <span class="font-mono text-xs uppercase tracking-wider opacity-45">
                    {featCat ? (isAr ? featCat.name_ar : featCat.name_en) : featuredPost.post_type}
                  </span>
                  {#if isAr ? featuredPost.excerpt_ar : featuredPost.excerpt_en}
                    <p class="max-w-xl text-sm leading-relaxed opacity-65 md:text-base">
                      {isAr ? featuredPost.excerpt_ar : featuredPost.excerpt_en}
                    </p>
                  {/if}
                </div>
              {/if}
            </div>
            <h2 class="mt-4 text-xl font-medium tracking-tight group-hover:opacity-75">
              {isAr ? featuredPost.title_ar : featuredPost.title_en}
            </h2>
            <div class="mt-1.5 flex items-center gap-2 text-xs opacity-55">
              {#if featCat}
                <span>{isAr ? featCat.name_ar : featCat.name_en}</span>
                <span>·</span>
              {/if}
              <span>{formatDate(featuredPost.published_at || featuredPost.created_at)}</span>
            </div>
          </a>

          {#if secondaryPost}
            {@const secCat = categoryMap.get(secondaryPost.category_id)}
            <a href="/m/{secondaryPost.slug}" class="group block">
              <div class="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-current/[0.04]">
                {#if secondaryPost.og_image_url}
                  <div class="h-full w-full transition duration-300 ease-out group-hover:scale-[1.015] motion-reduce:transition-none">
                    <BlurMedia
                      type={isVideoMediaUrl(secondaryPost.og_image_url) ? "video" : "image"}
                      src={secondaryPost.og_image_url}
                      alt={isAr ? secondaryPost.title_ar : secondaryPost.title_en}
                      loading="eager"
                      fetchpriority="high"
                    />
                  </div>
                {:else}
                  <div class="flex h-full w-full flex-col justify-between p-6">
                    <span class="font-mono text-xs uppercase tracking-wider opacity-45">
                      {secCat ? (isAr ? secCat.name_ar : secCat.name_en) : secondaryPost.post_type}
                    </span>
                    {#if isAr ? secondaryPost.excerpt_ar : secondaryPost.excerpt_en}
                      <p class="line-clamp-3 text-sm leading-relaxed opacity-65">
                        {isAr ? secondaryPost.excerpt_ar : secondaryPost.excerpt_en}
                      </p>
                    {/if}
                  </div>
                {/if}
              </div>
              <h3 class="mt-4 text-lg font-medium tracking-tight group-hover:opacity-75">
                {isAr ? secondaryPost.title_ar : secondaryPost.title_en}
              </h3>
              <div class="mt-1.5 flex items-center gap-2 text-xs opacity-55">
                {#if secCat}
                  <span>{isAr ? secCat.name_ar : secCat.name_en}</span>
                  <span>·</span>
                {/if}
                <span>{formatDate(secondaryPost.published_at || secondaryPost.created_at)}</span>
              </div>
            </a>
          {/if}
        </div>
      {/if}

      {#if restPosts.length > 0}
        <div class="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {#each restPosts as post (post.id)}
            {@const cat = categoryMap.get(post.category_id)}
            <a href="/m/{post.slug}" class="group block">
              <div class="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-current/[0.04]">
                {#if post.og_image_url}
                  <div class="h-full w-full transition duration-300 ease-out group-hover:scale-[1.015] motion-reduce:transition-none">
                    <BlurMedia
                      type={isVideoMediaUrl(post.og_image_url) ? "video" : "image"}
                      src={post.og_image_url}
                      alt={isAr ? post.title_ar : post.title_en}
                      loading="lazy"
                    />
                  </div>
                {:else}
                  <div class="flex h-full w-full flex-col justify-between p-6">
                    <span class="font-mono text-xs uppercase tracking-wider opacity-45">
                      {cat ? (isAr ? cat.name_ar : cat.name_en) : post.post_type}
                    </span>
                    {#if isAr ? post.excerpt_ar : post.excerpt_en}
                      <p class="line-clamp-3 text-sm leading-relaxed opacity-65">
                        {isAr ? post.excerpt_ar : post.excerpt_en}
                      </p>
                    {/if}
                  </div>
                {/if}
              </div>
              <h3 class="mt-3.5 text-base font-medium tracking-tight group-hover:opacity-75">
                {isAr ? post.title_ar : post.title_en}
              </h3>
              <div class="mt-1 flex items-center gap-2 text-xs opacity-55">
                {#if cat}
                  <span>{isAr ? cat.name_ar : cat.name_en}</span>
                  <span>·</span>
                {/if}
                <span>{formatDate(post.published_at || post.created_at)}</span>
              </div>
            </a>
          {/each}
        </div>
      {/if}
    {/if}

    {#if totalPages > 1}
      <nav class="mt-14 flex items-center justify-between border-t border-current/10 pt-6 text-xs" aria-label={m.newsroom_pagination_aria()}>
        <a
          href={buildNewsroomUrl({ page: Math.max(1, page - 1) })}
          data-sveltekit-replacestate
          data-sveltekit-noscroll
          aria-disabled={page <= 1}
          onclick={(e) => {
            e.preventDefault();
            if (page > 1) goToPage(page - 1);
          }}
          class="opacity-70 transition hover:opacity-100 {page <= 1 ? 'pointer-events-none opacity-25' : ''}"
        >
          {m.newsroom_prev()}
        </a>
        <span class="font-mono opacity-55">
          {page} / {totalPages}
        </span>
        <a
          href={buildNewsroomUrl({ page: page + 1 })}
          data-sveltekit-replacestate
          data-sveltekit-noscroll
          aria-disabled={!hasNext}
          onclick={(e) => {
            e.preventDefault();
            if (hasNext) goToPage(page + 1);
          }}
          class="opacity-70 transition hover:opacity-100 {!hasNext ? 'pointer-events-none opacity-25' : ''}"
        >
          {m.newsroom_next()}
        </a>
      </nav>
    {/if}
  {/if}

  {#if !initialLoading}
    <div class="mt-auto border-t border-current/10 pt-8">
      <div class="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs opacity-65">
        <a href="/c/vision" class="transition hover:opacity-100">
          {m.newsroom_link_vision()}
        </a>
        <a href="/c/security" class="transition hover:opacity-100">
          {m.newsroom_link_security()}
        </a>
        <a href="/c/careers" class="transition hover:opacity-100">
          {m.newsroom_link_careers()}
        </a>
        <a href="/m/press" class="transition hover:opacity-100">
          {m.newsroom_link_press()}
        </a>
        <a href="/c/contact" class="transition hover:opacity-100">
          {m.newsroom_link_contact()}
        </a>
      </div>
    </div>
  {/if}
</div>
