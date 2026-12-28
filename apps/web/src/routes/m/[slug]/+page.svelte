<script lang="ts">
import { page } from "$app/state";
import { onMount } from "svelte";
import type {
  EditorialPost,
  EditorialPostSummary,
  MediaCategory,
  MediaTag,
} from "@mulverse/sdk";
import SeoHead from "#lib/components/seo-head.svelte";
import BlockRenderer from "#lib/components/media/block-renderer.svelte";
import {
  getPublicCategories,
  getPublicPostBySlug,
  getPublicPostsPaginated,
  getPublicTags,
} from "#lib/api/platform.js";
import { siteConfig } from "#lib/app/config/site.js";
import { getLocale } from "#lib/paraglide/runtime.js";

const locale = $derived(getLocale());
const isAr = $derived(locale === "ar");

let loading = $state(true);
let post = $state<EditorialPost | null>(null);
let categories = $state<MediaCategory[]>([]);
let tags = $state<MediaTag[]>([]);
let related = $state<EditorialPostSummary[]>([]);
let copied = $state(false);

async function loadSlug(slug: string): Promise<void> {
  loading = true;
  const [found, cats, tagList, recent] = await Promise.all([
    getPublicPostBySlug(slug),
    getPublicCategories(),
    getPublicTags(),
    getPublicPostsPaginated({ page: 1, per_page: 4 }),
  ]);
  post = found;
  categories = cats;
  tags = tagList;
  related = recent.items.filter((p) => p.slug !== slug).slice(0, 3);
  loading = false;
}

$effect(() => {
  const slug = page.params.slug;
  if (slug) {
    void loadSlug(slug);
  }
});

const category = $derived(
  post ? categories.find((c) => c.id === post?.category_id) : null,
);
const postTags = $derived(
  post ? tags.filter((t) => post?.tag_ids.includes(t.id)) : [],
);

const title = $derived(
  post
    ? isAr
      ? post.seo_title_ar || post.title_ar
      : post.seo_title_en || post.title_en
    : "Media Center | MULVERSE",
);

const description = $derived(
  post
    ? (isAr
        ? post.seo_description_ar || post.excerpt_ar || post.subtitle_ar
        : post.seo_description_en || post.excerpt_en || post.subtitle_en) ||
        post.title_en
    : "MULVERSE Media Center",
);

const shareUrl = $derived(
  post ? new URL(`/m/${post.slug}`, siteConfig.url).href : siteConfig.url,
);

function copyLink(): void {
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    void navigator.clipboard.writeText(window.location.href);
    copied = true;
    setTimeout(() => {
      copied = false;
    }, 2000);
  }
}
</script>

<SeoHead
  {title}
  {description}
  path="/m/{page.params.slug}"
  image={post?.og_image_url || siteConfig.image}
  type="article"
  publishedTime={post?.published_at || post?.created_at}
  section={category ? category.name_en : null}
/>

<article class="mx-auto min-h-[100svh] max-w-5xl px-4 pb-16 pt-24 sm:px-6 sm:pb-24 sm:pt-28 md:pt-32" dir={isAr ? "rtl" : "ltr"}>
  {#if loading}
    <div class="grid grid-cols-1 gap-12 lg:grid-cols-[220px_minmax(0,1fr)]">
      <div class="space-y-4">
        <div class="h-3 w-24 animate-pulse rounded bg-current/10"></div>
        <div class="h-3 w-32 animate-pulse rounded bg-current/10"></div>
        <div class="h-3 w-20 animate-pulse rounded bg-current/10"></div>
      </div>
      <div class="space-y-5">
        <div class="h-10 w-3/4 animate-pulse rounded bg-current/10"></div>
        <div class="h-4 w-full animate-pulse rounded bg-current/10"></div>
        <div class="h-4 w-5/6 animate-pulse rounded bg-current/10"></div>
        <div class="h-4 w-2/3 animate-pulse rounded bg-current/10"></div>
      </div>
    </div>
  {:else if !post}
    <div class="py-16 space-y-4">
      <h1 class="text-3xl font-medium">{isAr ? "المقال غير موجود" : "Article not found"}</h1>
      <a href="/m" class="inline-block text-sm underline underline-offset-4">
        {isAr ? "العودة إلى المركز الإعلامي" : "Back to Media Center"}
      </a>
    </div>
  {:else}
    <div class="grid grid-cols-1 gap-12 lg:grid-cols-[220px_minmax(0,1fr)]">
      <!-- Sticky Side Metadata & Share Rail -->
      <aside class="flex flex-col gap-4 border-b border-current/10 pb-6 lg:sticky lg:top-[calc(var(--nav-height,5rem)+2rem)] lg:self-start lg:border-b-0 lg:pb-0">
        <div>
          <a
            href="/m"
            class="inline-flex items-center gap-1.5 rounded-full border border-current/15 px-3.5 py-1.5 text-xs font-medium transition hover:border-current/40 hover:bg-current/[0.04]"
          >
            {isAr ? "→ المركز الإعلامي" : "← Media Center"}
          </a>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs opacity-65 lg:flex-col lg:items-start lg:gap-2 lg:border-t lg:border-current/10 lg:pt-5">
          {#if category}
            <div class="font-medium opacity-100">{isAr ? category.name_ar : category.name_en}</div>
          {/if}
          {#if post.published_at || post.created_at}
            <div>
              {new Date(post.published_at || post.created_at).toLocaleDateString(
                isAr ? "ar-SA" : "en-US",
                { year: "numeric", month: "long", day: "numeric" },
              )}
            </div>
          {/if}
          <div>{post.reading_time_minutes} {isAr ? "دقائق قراءة" : "min read"}</div>
        </div>

        {#if postTags.length > 0}
          <div class="mt-5 flex flex-wrap gap-1.5 border-t border-current/10 pt-4">
            {#each postTags as tag (tag.id)}
              <span class="text-[11px] opacity-60">#{isAr ? tag.name_ar : tag.name_en}</span>
            {/each}
          </div>
        {/if}

        <div class="flex flex-wrap items-center gap-2 text-xs lg:border-t lg:border-current/10 lg:pt-4">
          <button
            type="button"
            onclick={copyLink}
            class="rounded-full border border-current/15 px-3 py-1 transition hover:border-current/40 hover:bg-current/[0.04]"
          >
            {copied ? (isAr ? "تم النسخ" : "Copied") : (isAr ? "نسخ الرابط" : "Copy link")}
          </button>
          <a
            href="https://twitter.com/intent/tweet?url={encodeURIComponent(shareUrl)}&text={encodeURIComponent(title)}"
            target="_blank"
            rel="noopener noreferrer"
            class="rounded-full border border-current/15 px-3 py-1 transition hover:border-current/40 hover:bg-current/[0.04]"
          >
            X
          </a>
          <a
            href="https://www.linkedin.com/sharing/share-offsite/?url={encodeURIComponent(shareUrl)}"
            target="_blank"
            rel="noopener noreferrer"
            class="rounded-full border border-current/15 px-3 py-1 transition hover:border-current/40 hover:bg-current/[0.04]"
          >
            LinkedIn
          </a>
        </div>
      </aside>

      <!-- Main Article Content -->
      <div class="min-w-0">
        <header class="border-b border-current/10 pb-8">
          <h1 class="text-3xl font-medium tracking-tight md:text-5xl">
            {isAr ? post.title_ar : post.title_en}
          </h1>

          {#if post.subtitle_en || post.subtitle_ar}
            <p class="mt-4 text-lg leading-relaxed opacity-70">
              {isAr ? post.subtitle_ar || post.subtitle_en : post.subtitle_en}
            </p>
          {/if}
        </header>

        <div class="py-10">
          <BlockRenderer
            bodyJson={isAr ? post.body_json_ar || post.body_json_en : post.body_json_en}
            dir={isAr ? "rtl" : "ltr"}
          />
        </div>

        {#if related.length > 0}
          <section class="border-t border-current/10 pt-10">
            <h2 class="text-xs font-medium opacity-55">
              {isAr ? "اقرأ أيضاً" : "Related"}
            </h2>
            <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {#each related as rel (rel.id)}
                <a
                  href="/m/{rel.slug}"
                  class="rounded-xl bg-current/[0.03] p-4 transition hover:bg-current/[0.06]"
                >
                  <div class="text-[11px] opacity-55">{rel.post_type}</div>
                  <div class="mt-1.5 text-sm font-medium line-clamp-2">
                    {isAr ? rel.title_ar : rel.title_en}
                  </div>
                </a>
              {/each}
            </div>
          </section>
        {/if}
      </div>
    </div>
  {/if}
</article>
