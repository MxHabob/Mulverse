<script lang="ts">
import { onMount } from "svelte";
import type { EditorialPost, MediaCategory, MediaTag } from "@mulverse/sdk";
import SeoHead from "#lib/components/seo-head.svelte";
import {
  getPublicCategories,
  getPublicPosts,
  getPublicTags,
} from "#lib/api/platform.js";
import { getLocale } from "#lib/paraglide/runtime.js";

const locale = $derived(getLocale());
const isAr = $derived(locale === "ar");

let loading = $state(true);
let categories = $state<MediaCategory[]>([]);
let tags = $state<MediaTag[]>([]);
let posts = $state<EditorialPost[]>([]);

let activeCategory = $state("");
let activeTag = $state("");
let searchQuery = $state("");

onMount(async () => {
  const [cats, tagList, postList] = await Promise.all([
    getPublicCategories(),
    getPublicTags(),
    getPublicPosts(),
  ]);
  categories = cats;
  tags = tagList;
  posts = postList;
  loading = false;
});

const categoryMap = $derived(new Map(categories.map((c) => [c.id, c])));

const filteredPosts = $derived(
  posts.filter((post) => {
    if (activeCategory) {
      const cat = categoryMap.get(post.category_id);
      if (!cat || cat.slug !== activeCategory) return false;
    }
    if (activeTag) {
      const tag = tags.find((t) => t.slug === activeTag);
      if (!tag || !post.tag_ids.includes(tag.id)) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hay =
        `${post.title_en} ${post.title_ar} ${post.excerpt_en ?? ""} ${post.excerpt_ar ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }),
);

const featuredPost = $derived(
  filteredPosts.find((p) => p.featured) ?? filteredPosts[0] ?? null,
);
const gridPosts = $derived(
  featuredPost
    ? filteredPosts.filter((p) => p.id !== featuredPost.id)
    : filteredPosts,
);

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
  title={isAr ? "المركز الإعلامي | مولفيرس" : "Media Center | MULVERSE"}
  description={isAr
    ? "أخبار مولفيرس، إعلانات المنتجات، الأبحاث، الهندسة التقنية، والموارد الصحفية."
    : "Official MULVERSE newsroom, product announcements, research & innovation, engineering deep-dives, stories, events, and press kit."}
  path="/m"
/>

<div class="mx-auto max-w-6xl px-6 py-28 md:py-36" dir={isAr ? "rtl" : "ltr"}>
  <header class="flex flex-wrap items-end justify-between gap-6 border-b border-current/15 pb-10">
    <div>
      <p class="font-mono text-xs uppercase tracking-[0.2em] opacity-60">
        {isAr ? "مولفيرس · المنصة التحريرية" : "MULVERSE · Editorial & Newsroom"}
      </p>
      <h1 class="mt-3 text-4xl font-semibold tracking-tight md:text-6xl">
        {isAr ? "المركز الإعلامي" : "Media Center"}
      </h1>
    </div>
    <div class="flex flex-wrap items-center gap-3 text-xs font-mono">
      <a href="/m/press" class="rounded-full border border-current/25 px-4 py-2 transition hover:border-current">
        {isAr ? "المكتبة الصحفية والشعارات" : "Press Kit & Logos"}
      </a>
      <a href="/m/rss.xml" class="rounded-full border border-current/25 px-4 py-2 transition hover:border-current">
        RSS
      </a>
    </div>
  </header>

  <!-- Search & Category Tabs -->
  <div class="mt-8 flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onclick={() => (activeCategory = "")}
          class="rounded-full border px-3.5 py-1.5 text-xs font-medium transition {activeCategory === ''
            ? 'border-current bg-current/10'
            : 'border-current/20 opacity-70 hover:opacity-100'}"
        >
          {isAr ? "الكل" : "All"}
        </button>
        {#each categories as cat (cat.id)}
          <button
            type="button"
            onclick={() => (activeCategory = cat.slug)}
            class="rounded-full border px-3.5 py-1.5 text-xs font-medium transition {activeCategory === cat.slug
              ? 'border-current bg-current/10'
              : 'border-current/20 opacity-70 hover:opacity-100'}"
          >
            {isAr ? cat.name_ar : cat.name_en}
          </button>
        {/each}
      </div>

      <input
        type="search"
        bind:value={searchQuery}
        placeholder={isAr ? "ابحث في المقالات والأخبار..." : "Search articles, research, news..."}
        class="w-full rounded-full border border-current/20 bg-transparent px-4 py-2 text-sm sm:w-64"
      />
    </div>

    {#if tags.length > 0}
      <div class="flex flex-wrap items-center gap-1.5">
        {#each tags as tag (tag.id)}
          <button
            type="button"
            onclick={() => (activeTag = activeTag === tag.slug ? "" : tag.slug)}
            class="rounded-md border px-2.5 py-0.5 font-mono text-[11px] transition {activeTag === tag.slug
              ? 'border-current bg-current/10'
              : 'border-current/15 opacity-60 hover:opacity-100'}"
          >
            #{isAr ? tag.name_ar : tag.name_en}
          </button>
        {/each}
      </div>
    {/if}
  </div>

  {#if loading}
    <div class="py-16 text-center text-sm opacity-60">
      {isAr ? "جاري تحميل المركز الإعلامي..." : "Loading editorial feed..."}
    </div>
  {:else if filteredPosts.length === 0}
    <div class="mt-12 rounded-2xl border border-dashed border-current/20 p-12 text-center text-sm opacity-65">
      {isAr ? "لا توجد منشورات مطابقة لبحثك." : "No publications match your current filters."}
    </div>
  {:else}
    {#if featuredPost}
      {@const featCat = categoryMap.get(featuredPost.category_id)}
      <a
        href="/m/{featuredPost.slug}"
        class="mt-10 block rounded-2xl border border-current/20 p-8 md:p-12 transition hover:border-current/50"
      >
        <div class="flex flex-wrap items-center gap-3 font-mono text-xs uppercase opacity-65">
          {#if featCat}
            <span>{isAr ? featCat.name_ar : featCat.name_en}</span>
          {/if}
          <span>·</span>
          <span>{formatDate(featuredPost.published_at || featuredPost.created_at)}</span>
          <span>·</span>
          <span>{featuredPost.reading_time_minutes} {isAr ? "دقائق قراءة" : "min read"}</span>
        </div>
        <h2 class="mt-4 text-3xl font-semibold tracking-tight md:text-5xl">
          {isAr ? featuredPost.title_ar : featuredPost.title_en}
        </h2>
        {#if featuredPost.excerpt_en || featuredPost.excerpt_ar}
          <p class="mt-4 max-w-3xl text-base leading-relaxed opacity-75">
            {isAr ? featuredPost.excerpt_ar || featuredPost.excerpt_en : featuredPost.excerpt_en}
          </p>
        {/if}
        <span class="mt-6 inline-block text-sm font-medium underline underline-offset-4">
          {isAr ? "اقرأ المقال كاملاً ←" : "Read full story →"}
        </span>
      </a>
    {/if}

    {#if gridPosts.length > 0}
      <div class="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {#each gridPosts as post (post.id)}
          {@const cat = categoryMap.get(post.category_id)}
          <a
            href="/m/{post.slug}"
            class="flex flex-col justify-between rounded-xl border border-current/15 p-6 transition hover:border-current/45"
          >
            <div>
              <div class="flex items-center justify-between gap-2 font-mono text-[11px] uppercase opacity-60">
                <span>{cat ? (isAr ? cat.name_ar : cat.name_en) : post.post_type}</span>
                <span>{formatDate(post.published_at || post.created_at)}</span>
              </div>
              <h3 class="mt-3 text-xl font-semibold tracking-tight">
                {isAr ? post.title_ar : post.title_en}
              </h3>
              {#if post.excerpt_en || post.excerpt_ar}
                <p class="mt-2.5 text-sm leading-relaxed opacity-75 line-clamp-3">
                  {isAr ? post.excerpt_ar || post.excerpt_en : post.excerpt_en}
                </p>
              {/if}
            </div>
            <div class="mt-5 flex items-center justify-between border-t border-current/10 pt-3 font-mono text-xs opacity-65">
              <span>{post.reading_time_minutes} {isAr ? "د" : "min"}</span>
              <span>{isAr ? "قراءة" : "Read →"}</span>
            </div>
          </a>
        {/each}
      </div>
    {/if}
  {/if}
</div>
