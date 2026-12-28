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
import { m } from "#lib/paraglide/messages.js";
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

const shareText = $derived(`${title} ${m.newsroom_share_suffix()}`);

const facebookShareHref = $derived(
  `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
);
const linkedInShareHref = $derived(
  `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
);
const xShareHref = $derived(
  `https://x.com/intent/post?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}&hashtags=mulverse`,
);

function openSharePopup(event: MouseEvent, href: string): void {
  event.preventDefault();
  window.open(
    href,
    "mulverse-share",
    "noopener,noreferrer,width=600,height=520",
  );
}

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

<article class="mx-auto min-h-[100svh] w-full max-w-[84rem] px-4 pb-16 pt-24 sm:px-6 sm:pb-24 sm:pt-28 md:pt-32 lg:px-10 xl:px-12" dir={isAr ? "rtl" : "ltr"}>
  {#if loading}
    <div class="grid grid-cols-1 gap-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[270px_minmax(0,1fr)] xl:gap-16">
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
      <h1 class="text-3xl font-medium">{m.newsroom_article_not_found()}</h1>
      <a href="/m" class="inline-block text-sm underline underline-offset-4">
        {m.newsroom_back_full()}
      </a>
    </div>
  {:else}
    <div class="grid grid-cols-1 gap-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[270px_minmax(0,1fr)] xl:gap-16">
      <!-- Sticky Side Metadata & Share Rail -->
      <aside class="flex flex-col gap-4 border-b border-current/10 pb-6 lg:sticky lg:top-[calc(var(--nav-height,5rem)+2rem)] lg:self-start lg:border-b-0 lg:pb-0">
        <div>
          <a
            href="/m"
            class="inline-flex items-center gap-1.5 rounded-full border border-current/15 px-3.5 py-1.5 text-xs font-medium transition hover:border-current/40 hover:bg-current/[0.04]"
          >
            {m.newsroom_back()}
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
          <div>{m.newsroom_min_read({ minutes: String(post.reading_time_minutes) })}</div>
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
            class="inline-flex h-9 items-center rounded-full border border-current/20 px-3.5 transition-colors hover:border-current/50 hover:bg-current/[0.05]"
          >
            {copied ? m.newsroom_copied() : m.newsroom_copy_link()}
          </button>
          <a
            href={facebookShareHref}
            target="_blank"
            rel="noopener noreferrer"
            onclick={(e) => openSharePopup(e, facebookShareHref)}
            aria-label={m.newsroom_share_facebook()}
            class="inline-flex size-9 items-center justify-center rounded-full border border-current/20 transition-colors hover:border-current/50 hover:bg-current/[0.05]"
          >
            <svg class="size-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
            </svg>
          </a>
          <a
            href={linkedInShareHref}
            target="_blank"
            rel="noopener noreferrer"
            onclick={(e) => openSharePopup(e, linkedInShareHref)}
            aria-label={m.newsroom_share_linkedin()}
            class="inline-flex size-9 items-center justify-center rounded-full border border-current/20 transition-colors hover:border-current/50 hover:bg-current/[0.05]"
          >
            <svg class="size-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
            </svg>
          </a>
          <a
            href={xShareHref}
            target="_blank"
            rel="noopener noreferrer"
            onclick={(e) => openSharePopup(e, xShareHref)}
            aria-label={m.newsroom_share_x()}
            class="inline-flex size-9 items-center justify-center rounded-full border border-current/20 transition-colors hover:border-current/50 hover:bg-current/[0.05]"
          >
            <svg class="size-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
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
              {m.newsroom_related()}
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
