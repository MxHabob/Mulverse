<script lang="ts">
import { onMount } from "svelte";
import type { EditorialPostSummary, MediaCategory } from "@mulverse/sdk";
import SeoHead from "#lib/components/seo-head.svelte";
import {
  getPublicCategories,
  getPublicPostsPaginated,
} from "#lib/api/platform.js";
import { scrollToSection } from "#lib/motion/scroll-manager.js";
import { getLocale } from "#lib/paraglide/runtime.js";

const locale = $derived(getLocale());
const isAr = $derived(locale === "ar");

let initialLoading = $state(true);
let loading = $state(true);
let categories = $state<MediaCategory[]>([]);
let posts = $state<EditorialPostSummary[]>([]);
let total = $state(0);
let page = $state(1);
let totalPages = $state(0);
let hasNext = $state(false);
const PER_PAGE = 12;

let activeCategory = $state("");
let searchQuery = $state("");
let sortOrder = $state<"newest" | "oldest">("newest");
let viewMode = $state<"grid" | "list">("grid");
let searchOpen = $state(false);
let searchTimer: ReturnType<typeof setTimeout> | null = null;

async function fetchPage(nextPage = page): Promise<void> {
  loading = true;
  const res = await getPublicPostsPaginated({
    page: nextPage,
    per_page: PER_PAGE,
    category: activeCategory || undefined,
    search: searchQuery.trim() || undefined,
    sort: sortOrder,
  });
  posts = res.items;
  total = res.total;
  page = res.page;
  totalPages = res.total_pages;
  hasNext = res.has_next;
  loading = false;
}

onMount(async () => {
  const [cats, firstPage] = await Promise.all([
    getPublicCategories(),
    getPublicPostsPaginated({ page: 1, per_page: PER_PAGE, sort: sortOrder }),
  ]);
  categories = cats;
  posts = firstPage.items;
  total = firstPage.total;
  page = firstPage.page;
  totalPages = firstPage.total_pages;
  hasNext = firstPage.has_next;
  loading = false;
  initialLoading = false;
});

function selectCategory(slug: string): void {
  if (activeCategory === slug) return;
  activeCategory = slug;
  page = 1;
  void fetchPage(1);
}

function toggleSort(): void {
  sortOrder = sortOrder === "newest" ? "oldest" : "newest";
  page = 1;
  void fetchPage(1);
}

function handleSearchInput(): void {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    page = 1;
    void fetchPage(1);
  }, 280);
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
  title={isAr ? "المركز الإعلامي | مولفيرس" : "Recent news | MULVERSE"}
  description={isAr
    ? "أخبار مولفيرس، إعلانات المنتجات، الأبحاث، الهندسة التقنية."
    : "MULVERSE newsroom, product announcements, research, and engineering."}
  path="/m"
/>

<div class="mx-auto flex min-h-[100svh] max-w-6xl flex-col px-4 pb-16 pt-24 sm:px-6 sm:pb-24 sm:pt-28 md:pt-32 lg:px-8" dir={isAr ? "rtl" : "ltr"}>
  {#if hasAnyContent}
    <header>
      <h1 class="text-3xl font-medium tracking-tight sm:text-4xl md:text-5xl">
        {isAr ? "المركز الإعلامي" : "Recent news"}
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
      {isAr ? "لا توجد منشورات حالياً." : "No publications yet."}
    </div>
  {:else}
    <!-- OpenAI-style Horizontal Tabs & Controls -->
    <div class="mt-6 flex flex-col gap-3 border-b border-current/10 pb-3 sm:mt-8 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-4 overflow-x-auto whitespace-nowrap pb-1 text-sm sm:gap-6 sm:pb-0">
        <button
          type="button"
          onclick={() => selectCategory("")}
          class="transition {activeCategory === ''
            ? 'font-medium opacity-100'
            : 'opacity-50 hover:opacity-100'}"
        >
          {isAr ? "الكل" : "All"}
        </button>
        {#each visibleCategories as cat (cat.id)}
          <button
            type="button"
            onclick={() => selectCategory(cat.slug)}
            class="transition {activeCategory === cat.slug
              ? 'font-medium opacity-100'
              : 'opacity-50 hover:opacity-100'}"
          >
            {isAr ? cat.name_ar : cat.name_en}
          </button>
        {/each}
      </div>

      <div class="flex w-full items-center justify-between gap-3 text-xs sm:w-auto sm:justify-end sm:gap-4">
        {#if searchOpen}
          <input
            type="search"
            bind:value={searchQuery}
            oninput={handleSearchInput}
            placeholder={isAr ? "بحث..." : "Search..."}
            class="min-w-0 flex-1 border-b border-current/25 bg-transparent py-1 text-xs outline-none focus:border-current sm:w-44 sm:flex-none"
          />
        {/if}
        <button
          type="button"
          onclick={() => (searchOpen = !searchOpen)}
          class="opacity-60 transition hover:opacity-100"
          aria-label={isAr ? "بحث" : "Search"}
        >
          {isAr ? "بحث" : "Filter"}
        </button>
        <button
          type="button"
          onclick={toggleSort}
          class="opacity-60 transition hover:opacity-100"
        >
          {sortOrder === "newest" ? (isAr ? "الأحدث ⌄" : "Sort ⌄") : (isAr ? "الأقدم ⌃" : "Oldest ⌃")}
        </button>
        <div class="flex items-center gap-1.5 opacity-65">
          <button
            type="button"
            onclick={() => (viewMode = "grid")}
            class="p-1 transition {viewMode === 'grid' ? 'opacity-100' : 'opacity-45 hover:opacity-100'}"
            aria-label="Grid view"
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
            aria-label="List view"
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
        {isAr ? "لا توجد منشورات مطابقة." : "No matching publications."}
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
        <div class="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <a
            href="/m/{featuredPost.slug}"
            class="group block {secondaryPost ? 'lg:col-span-2' : 'lg:col-span-3'}"
          >
            <div class="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-current/[0.04]">
              {#if featuredPost.og_image_url}
                <img
                  src={featuredPost.og_image_url}
                  alt={isAr ? featuredPost.title_ar : featuredPost.title_en}
                  class="h-full w-full object-cover transition duration-300 ease-out group-hover:scale-[1.015] motion-reduce:transition-none"
                  loading="lazy"
                />
              {:else}
                <div class="flex h-full w-full flex-col justify-end p-8 md:p-10">
                  <p class="max-w-xl text-2xl font-medium tracking-tight md:text-4xl">
                    {isAr ? featuredPost.title_ar : featuredPost.title_en}
                  </p>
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
                  <img
                    src={secondaryPost.og_image_url}
                    alt={isAr ? secondaryPost.title_ar : secondaryPost.title_en}
                    class="h-full w-full object-cover transition duration-300 ease-out group-hover:scale-[1.015] motion-reduce:transition-none"
                    loading="lazy"
                  />
                {:else}
                  <div class="flex h-full w-full flex-col justify-between p-6">
                    <span class="font-mono text-xs uppercase opacity-45">
                      {secCat ? (isAr ? secCat.name_ar : secCat.name_en) : secondaryPost.post_type}
                    </span>
                    <p class="text-xl font-medium tracking-tight">
                      {isAr ? secondaryPost.title_ar : secondaryPost.title_en}
                    </p>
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
        <div class="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {#each restPosts as post (post.id)}
            {@const cat = categoryMap.get(post.category_id)}
            <a href="/m/{post.slug}" class="group block">
              <div class="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-current/[0.04]">
                {#if post.og_image_url}
                  <img
                    src={post.og_image_url}
                    alt={isAr ? post.title_ar : post.title_en}
                    class="h-full w-full object-cover transition duration-300 ease-out group-hover:scale-[1.015] motion-reduce:transition-none"
                    loading="lazy"
                  />
                {:else}
                  <div class="flex h-full w-full flex-col justify-between p-6">
                    <span class="font-mono text-xs uppercase opacity-45">
                      {cat ? (isAr ? cat.name_ar : cat.name_en) : post.post_type}
                    </span>
                    <p class="text-lg font-medium tracking-tight">
                      {isAr ? post.title_ar : post.title_en}
                    </p>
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
      <nav class="mt-14 flex items-center justify-between border-t border-current/10 pt-6 text-xs" aria-label="Pagination">
        <button
          type="button"
          disabled={page <= 1}
          onclick={() => goToPage(page - 1)}
          class="opacity-70 transition hover:opacity-100 disabled:opacity-25"
        >
          {isAr ? "→ السابق" : "← Previous"}
        </button>
        <span class="font-mono opacity-55">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={!hasNext}
          onclick={() => goToPage(page + 1)}
          class="opacity-70 transition hover:opacity-100 disabled:opacity-25"
        >
          {isAr ? "التالي ←" : "Next →"}
        </button>
      </nav>
    {/if}
  {/if}

  {#if !initialLoading}
    <div class="mt-auto border-t border-current/10 pt-8">
      <div class="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs opacity-65">
        <a href="/c/vision" class="transition hover:opacity-100">
          {isAr ? "الرؤية والميثاق" : "Vision & Charter"}
        </a>
        <a href="/c/security" class="transition hover:opacity-100">
          {isAr ? "الأمن والموثوقية" : "Security & Trust"}
        </a>
        <a href="/c/careers" class="transition hover:opacity-100">
          {isAr ? "الوظائف" : "Careers"}
        </a>
        <a href="/m/press" class="transition hover:opacity-100">
          {isAr ? "المكتبة الصحفية" : "Press Kit"}
        </a>
        <a href="/c/contact" class="transition hover:opacity-100">
          {isAr ? "التواصل" : "Contact"}
        </a>
      </div>
    </div>
  {/if}
</div>
