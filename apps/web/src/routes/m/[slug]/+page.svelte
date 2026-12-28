<script lang="ts">
import { page } from "$app/state";
import { onMount } from "svelte";
import type { EditorialPost, MediaCategory, MediaTag } from "@mulverse/sdk";
import SeoHead from "#lib/components/seo-head.svelte";
import BlockRenderer from "#lib/components/media/block-renderer.svelte";
import {
  getPublicCategories,
  getPublicPostBySlug,
  getPublicPosts,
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
let related = $state<EditorialPost[]>([]);
let copied = $state(false);

async function loadSlug(slug: string): Promise<void> {
  loading = true;
  const [found, cats, tagList, allPosts] = await Promise.all([
    getPublicPostBySlug(slug),
    getPublicCategories(),
    getPublicTags(),
    getPublicPosts(),
  ]);
  post = found;
  categories = cats;
  tags = tagList;
  related = allPosts.filter((p) => p.slug !== slug).slice(0, 3);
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
    setTimeout(() => (copied = false), 2000);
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

<article class="mx-auto max-w-3xl px-6 py-28 md:py-36" dir={isAr ? "rtl" : "ltr"}>
  <a href="/m" class="font-mono text-xs uppercase tracking-wider opacity-60 hover:opacity-100">
    {isAr ? "→ العودة إلى المركز الإعلامي" : "← Back to Media Center"}
  </a>

  {#if loading}
    <div class="py-16 text-sm opacity-60">{isAr ? "جاري التحميل..." : "Loading article..."}</div>
  {:else if !post}
    <div class="py-16 space-y-4">
      <h1 class="text-3xl font-semibold">{isAr ? "المقال غير موجود" : "Article not found"}</h1>
      <a href="/m" class="inline-block underline underline-offset-4">
        {isAr ? "تصفح المركز الإعلامي" : "Browse Media Center"}
      </a>
    </div>
  {:else}
    <header class="mt-6 border-b border-current/15 pb-8">
      <div class="flex flex-wrap items-center gap-3 font-mono text-xs uppercase opacity-65">
        {#if category}
          <span>{isAr ? category.name_ar : category.name_en}</span>
          <span>·</span>
        {/if}
        {#if post.published_at || post.created_at}
          <span>
            {new Date(post.published_at || post.created_at).toLocaleDateString(
              isAr ? "ar-SA" : "en-US",
              { year: "numeric", month: "long", day: "numeric" },
            )}
          </span>
          <span>·</span>
        {/if}
        <span>{post.reading_time_minutes} {isAr ? "دقائق قراءة" : "min read"}</span>
      </div>

      <h1 class="mt-4 text-3xl font-semibold tracking-tight md:text-5xl">
        {isAr ? post.title_ar : post.title_en}
      </h1>

      {#if post.subtitle_en || post.subtitle_ar}
        <p class="mt-4 text-lg leading-relaxed opacity-75">
          {isAr ? post.subtitle_ar || post.subtitle_en : post.subtitle_en}
        </p>
      {/if}

      <div class="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div class="flex flex-wrap gap-1.5">
          {#each postTags as tag (tag.id)}
            <span class="rounded-md border border-current/15 px-2.5 py-0.5 font-mono text-[11px] opacity-75">
              #{isAr ? tag.name_ar : tag.name_en}
            </span>
          {/each}
        </div>

        <div class="flex items-center gap-2 font-mono text-xs">
          <button
            type="button"
            onclick={copyLink}
            class="rounded-full border border-current/20 px-3 py-1 transition hover:border-current"
          >
            {copied ? (isAr ? "تم النسخ" : "Copied") : (isAr ? "نسخ الرابط" : "Copy link")}
          </button>
          <a
            href="https://twitter.com/intent/tweet?url={encodeURIComponent(shareUrl)}&text={encodeURIComponent(title)}"
            target="_blank"
            rel="noopener noreferrer"
            class="rounded-full border border-current/20 px-3 py-1 transition hover:border-current"
          >
            X
          </a>
          <a
            href="https://www.linkedin.com/sharing/share-offsite/?url={encodeURIComponent(shareUrl)}"
            target="_blank"
            rel="noopener noreferrer"
            class="rounded-full border border-current/20 px-3 py-1 transition hover:border-current"
          >
            LinkedIn
          </a>
        </div>
      </div>
    </header>

    <div class="py-10">
      <BlockRenderer
        bodyJson={isAr ? post.body_json_ar || post.body_json_en : post.body_json_en}
        dir={isAr ? "rtl" : "ltr"}
      />
    </div>

    {#if related.length > 0}
      <section class="border-t border-current/15 pt-10">
        <h2 class="font-mono text-xs uppercase tracking-wider opacity-60">
          {isAr ? "اقرأ أيضاً" : "More from MULVERSE Media Center"}
        </h2>
        <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {#each related as rel (rel.id)}
            <a
              href="/m/{rel.slug}"
              class="rounded-xl border border-current/15 p-4 transition hover:border-current/45"
            >
              <div class="font-mono text-[10px] uppercase opacity-55">{rel.post_type}</div>
              <div class="mt-2 font-medium text-sm line-clamp-2">
                {isAr ? rel.title_ar : rel.title_en}
              </div>
            </a>
          {/each}
        </div>
      </section>
    {/if}
  {/if}
</article>
