<script lang="ts">
import { goto } from "$app/navigation";
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import { getContext } from "svelte";
import {
  ArrowLeft,
  Calendar,
  Eye,
  Globe,
  History,
  Save,
  Send,
  Sparkles,
  Tag as TagIcon,
  Upload,
  UserCheck,
} from "@lucide/svelte";
import { uploadMediaToR2 } from "#lib/storage/r2-upload.js";
import { Button } from "@mulverse/ui/components/ui/button";
import { Input } from "@mulverse/ui/components/ui/input";
import { Textarea } from "@mulverse/ui/components/ui/textarea";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
} from "#lib/core/dashboard-context.js";
import {
  companyEmployeesQueryOptions,
  createEditorialPostMutationOptions,
  editorialCategoriesQueryOptions,
  editorialPostQueryOptions,
  editorialPostRevisionsQueryOptions,
  editorialTagsQueryOptions,
  mediaAssetsQueryOptions,
  updateEditorialPostMutationOptions,
} from "#lib/queries.js";
import BlockEditor from "./block-editor.svelte";
import {
  parseBlocksJson,
  serializeBlocksJson,
  type EditorialBlock,
} from "./blocks.js";

type Props = {
  postId?: string | undefined;
};

let { postId }: Props = $props();
const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
const queryClient = useQueryClient();

const categoriesQuery = createQuery(() => editorialCategoriesQueryOptions());
const tagsQuery = createQuery(() => editorialTagsQueryOptions());
const employeesQuery = createQuery(() => companyEmployeesQueryOptions());
const assetsQuery = createQuery(() => mediaAssetsQueryOptions());
const postQuery = createQuery(() => editorialPostQueryOptions(postId ?? ""));
const revisionsQuery = createQuery(() =>
  editorialPostRevisionsQueryOptions(postId ?? ""),
);

const uploadCoverMutation = createMutation(() => ({
  mutationFn: (file: File) => uploadMediaToR2(file, "editorial"),
  onSuccess: (asset) => {
    coverAssetId = asset.id;
    ogImageUrl = asset.url;
    void queryClient.invalidateQueries({
      queryKey: ["dashboard", "media-assets"],
    });
    dashboard.notify("Image uploaded to Cloudflare R2", "success");
  },
  onError: (err: unknown) => {
    dashboard.notify(
      err instanceof Error ? err.message : "R2 upload failed",
      "error",
    );
  },
}));

function handleCoverUpload(event: Event): void {
  const input = event.currentTarget as HTMLInputElement;
  const file = input.files?.[0];
  if (file) {
    uploadCoverMutation.mutate(file);
    input.value = "";
  }
}

const createPostMutation = createMutation(() =>
  createEditorialPostMutationOptions(queryClient),
);
const updatePostMutation = createMutation(() =>
  updateEditorialPostMutationOptions(queryClient),
);

const categories = $derived(categoriesQuery.data ?? []);
const tags = $derived(tagsQuery.data ?? []);
const employees = $derived(employeesQuery.data ?? []);
const assets = $derived(assetsQuery.data ?? []);
const revisions = $derived(revisionsQuery.data ?? []);
const loading = $derived(
  categoriesQuery.isPending || (Boolean(postId) && postQuery.isPending),
);
const saving = $derived(
  createPostMutation.isPending || updatePostMutation.isPending,
);

let activeLang = $state<"en" | "ar">("en");
let showRevisions = $state(false);
let hydratedPostId = $state("");

// Form state
let slug = $state("");
let postType = $state("article");
let categoryId = $state("");
let status = $state("draft");
let featured = $state(false);
let titleEn = $state("");
let titleAr = $state("");
let subtitleEn = $state("");
let subtitleAr = $state("");
let excerptEn = $state("");
let excerptAr = $state("");
let blocksEn = $state<EditorialBlock[]>(parseBlocksJson(null));
let blocksAr = $state<EditorialBlock[]>(parseBlocksJson(null));
let coverAssetId = $state("");
let videoUrl = $state("");
let authorEmployeeId = $state("");
let reviewerEmployeeId = $state("");
let productSlug = $state("");
let eventLocation = $state("");
let seoTitleEn = $state("");
let seoTitleAr = $state("");
let seoDescriptionEn = $state("");
let seoDescriptionAr = $state("");
let ogImageUrl = $state("");
let selectedTagIds = $state<string[]>([]);
let changeSummary = $state("");

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function toggleTag(id: string): void {
  if (selectedTagIds.includes(id)) {
    selectedTagIds = selectedTagIds.filter((t) => t !== id);
  } else {
    selectedTagIds = [...selectedTagIds, id];
  }
}

$effect(() => {
  if (!categoryId && categories.length > 0 && !postId) {
    categoryId = categories[0]!.id;
  }
});

$effect(() => {
  const post = postQuery.data;
  if (post && post.id !== hydratedPostId) {
    hydratedPostId = post.id;
    slug = post.slug;
    postType = post.post_type;
    categoryId = post.category_id;
    status = post.status;
    featured = post.featured;
    titleEn = post.title_en;
    titleAr = post.title_ar;
    subtitleEn = post.subtitle_en ?? "";
    subtitleAr = post.subtitle_ar ?? "";
    excerptEn = post.excerpt_en ?? "";
    excerptAr = post.excerpt_ar ?? "";
    blocksEn = parseBlocksJson(post.body_json_en);
    blocksAr = parseBlocksJson(post.body_json_ar);
    coverAssetId = post.cover_asset_id ?? "";
    videoUrl = post.video_url ?? "";
    authorEmployeeId = post.author_employee_id ?? "";
    reviewerEmployeeId = post.reviewer_employee_id ?? "";
    productSlug = post.product_slug ?? "";
    eventLocation = post.event_location ?? "";
    seoTitleEn = post.seo_title_en ?? "";
    seoTitleAr = post.seo_title_ar ?? "";
    seoDescriptionEn = post.seo_description_en ?? "";
    seoDescriptionAr = post.seo_description_ar ?? "";
    ogImageUrl = post.og_image_url ?? "";
    selectedTagIds = post.tag_ids ?? [];
  }
});

async function savePost(nextStatus?: string): Promise<void> {
  if (!titleEn.trim()) {
    dashboard.notify("English title is required.", "error");
    return;
  }
  const finalSlug = slug.trim() || slugify(titleEn);
  if (!finalSlug) {
    dashboard.notify("A valid URL slug is required.", "error");
    return;
  }
  if (!categoryId) {
    dashboard.notify("Please select a category.", "error");
    return;
  }

  const targetStatus = nextStatus ?? status;
  try {
    const payload = {
      slug: finalSlug,
      post_type: postType,
      category_id: categoryId,
      status: targetStatus,
      featured,
      title_en: titleEn.trim(),
      title_ar: titleAr.trim() || titleEn.trim(),
      subtitle_en: subtitleEn.trim() || null,
      subtitle_ar: subtitleAr.trim() || null,
      excerpt_en: excerptEn.trim() || null,
      excerpt_ar: excerptAr.trim() || null,
      body_json_en: serializeBlocksJson(blocksEn),
      body_json_ar: serializeBlocksJson(blocksAr),
      cover_asset_id: coverAssetId || null,
      video_url: videoUrl.trim() || null,
      author_employee_id: authorEmployeeId || null,
      reviewer_employee_id: reviewerEmployeeId || null,
      product_slug: productSlug.trim() || null,
      event_location: eventLocation.trim() || null,
      seo_title_en: seoTitleEn.trim() || null,
      seo_title_ar: seoTitleAr.trim() || null,
      seo_description_en: seoDescriptionEn.trim() || null,
      seo_description_ar: seoDescriptionAr.trim() || null,
      og_image_url: ogImageUrl.trim() || null,
      tag_ids: selectedTagIds,
      change_summary: changeSummary.trim() || `Saved as ${targetStatus}`,
    };

    if (postId) {
      const updated = await updatePostMutation.mutateAsync({
        id: postId,
        input: payload,
      });
      status = updated.status;
      slug = updated.slug;
      changeSummary = "";
      dashboard.notify(`Post updated (${updated.status}).`, "success");
    } else {
      const created = await createPostMutation.mutateAsync(payload);
      dashboard.notify("Editorial post created.", "success");
      await goto(`/editorial/${created.id}`);
    }
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : "Failed to save editorial post.",
      "error",
    );
  }
}
</script>

<div class="flex flex-col gap-6 pb-12">
  <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
    <div class="flex items-center gap-3">
      <Button variant="ghost" size="sm" href="/editorial" class="gap-1.5">
        <ArrowLeft size={15} />
        Editorial Studio
      </Button>
      <span class="rounded-full border border-border px-2.5 py-0.5 font-mono text-xs uppercase text-muted-foreground">
        {status}
      </span>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      {#if postId}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onclick={() => (showRevisions = !showRevisions)}
          class="gap-1.5"
        >
          <History size={14} />
          Revisions ({revisions.length})
        </Button>
      {/if}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={saving}
        onclick={() => savePost("draft")}
        class="gap-1.5"
      >
        <Save size={14} />
        Save Draft
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={saving}
        onclick={() => savePost("in_review")}
        class="gap-1.5"
      >
        <Eye size={14} />
        Submit for Review
      </Button>
      <Button
        type="button"
        size="sm"
        disabled={saving}
        onclick={() => savePost("published")}
        class="gap-1.5"
      >
        <Send size={14} />
        Publish
      </Button>
    </div>
  </div>

  {#if loading}
    <div class="py-12 text-center text-sm text-muted-foreground">Loading editorial workspace...</div>
  {:else}
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
      <!-- Main Editor Column -->
      <div class="flex flex-col gap-5">
        <div class="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-card/40 p-2">
          <div class="flex items-center gap-1">
            <Button
              type="button"
              variant={activeLang === "en" ? "default" : "ghost"}
              size="sm"
              onclick={() => (activeLang = "en")}
            >
              English (EN)
            </Button>
            <Button
              type="button"
              variant={activeLang === "ar" ? "default" : "ghost"}
              size="sm"
              onclick={() => (activeLang = "ar")}
            >
              العربية (AR)
            </Button>
          </div>
          <div class="flex items-center gap-2 px-2 text-xs text-muted-foreground font-mono">
            <Globe size={13} />
            /media/{slug || "untitled"}
          </div>
        </div>

        {#if activeLang === "en"}
          <div class="flex flex-col gap-4" dir="ltr">
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-medium text-muted-foreground">Title (EN)</label>
              <Input
                value={titleEn}
                placeholder="Headline for the article or announcement..."
                class="text-lg font-semibold h-11"
                oninput={(e) => {
                  titleEn = e.currentTarget.value;
                  if (!postId && !slug) slug = slugify(titleEn);
                }}
              />
            </div>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div class="flex flex-col gap-1.5">
                <label class="text-xs font-medium text-muted-foreground">Subtitle (EN)</label>
                <Input
                  value={subtitleEn}
                  placeholder="Optional deck or subheadline"
                  oninput={(e) => (subtitleEn = e.currentTarget.value)}
                />
              </div>
              <div class="flex flex-col gap-1.5">
                <label class="text-xs font-medium text-muted-foreground">URL Slug</label>
                <Input
                  value={slug}
                  placeholder="mulverse-2026-architecture"
                  class="font-mono text-xs"
                  oninput={(e) => (slug = e.currentTarget.value)}
                />
              </div>
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-medium text-muted-foreground">Excerpt / Summary (EN)</label>
              <Textarea
                rows={2}
                value={excerptEn}
                placeholder="Concise summary for cards, RSS, and social previews..."
                oninput={(e) => (excerptEn = e.currentTarget.value)}
              />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-medium text-muted-foreground">Article Body (EN Blocks)</label>
              <BlockEditor
                blocks={blocksEn}
                dir="ltr"
                onchange={(next) => (blocksEn = next)}
              />
            </div>
          </div>
        {:else}
          <div class="flex flex-col gap-4" dir="rtl">
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-medium text-muted-foreground">العنوان الرئيسي (AR)</label>
              <Input
                value={titleAr}
                placeholder="عنوان المقال أو الإعلان باللغة العربية..."
                class="text-lg font-semibold h-11"
                oninput={(e) => (titleAr = e.currentTarget.value)}
              />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-medium text-muted-foreground">العنوان الفرعي (AR)</label>
              <Input
                value={subtitleAr}
                placeholder="عنوان فرعي اختياري"
                oninput={(e) => (subtitleAr = e.currentTarget.value)}
              />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-medium text-muted-foreground">المقتطف / الملخص (AR)</label>
              <Textarea
                rows={2}
                value={excerptAr}
                placeholder="ملخص موجز يظهر في البطاقات ومشاركات الشبكات..."
                oninput={(e) => (excerptAr = e.currentTarget.value)}
              />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-medium text-muted-foreground">محتوى المقال (AR Blocks)</label>
              <BlockEditor
                blocks={blocksAr}
                dir="rtl"
                onchange={(next) => (blocksAr = next)}
              />
            </div>
          </div>
        {/if}

        {#if showRevisions && revisions.length > 0}
          <div class="rounded-lg border border-border/60 bg-card/40 p-4">
            <h3 class="mb-3 flex items-center gap-2 text-sm font-semibold">
              <History size={15} />
              Revision History
            </h3>
            <div class="flex flex-col gap-2">
              {#each revisions as rev (rev.id)}
                <div class="flex items-center justify-between rounded-md border border-border/50 bg-background/70 px-3 py-2 text-xs">
                  <div>
                    <span class="font-mono font-semibold">v{rev.version_number}</span>
                    <span class="ms-2 text-muted-foreground">{rev.change_summary || "Snapshot"}</span>
                  </div>
                  <span class="font-mono text-muted-foreground">
                    {new Date(rev.created_at).toLocaleString()}
                  </span>
                </div>
              {/each}
            </div>
          </div>
        {/if}
      </div>

      <!-- Inspector Sidebar -->
      <aside class="flex flex-col gap-4">
        <div class="rounded-lg border border-border/60 bg-card/40 p-4 flex flex-col gap-3">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Classification & Workflow
          </h3>
          <div class="flex flex-col gap-1.5">
            <label class="text-xs text-muted-foreground">Post Type</label>
            <select
              class="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
              bind:value={postType}
            >
              <option value="article">Editorial Article</option>
              <option value="news">News</option>
              <option value="announcement">Product Announcement</option>
              <option value="research">Research & Innovation</option>
              <option value="engineering">Engineering</option>
              <option value="story">Story</option>
              <option value="event">Event</option>
            </select>
          </div>

          <div class="flex flex-col gap-1.5">
            <label class="text-xs text-muted-foreground">Media Center Category</label>
            <select
              class="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
              bind:value={categoryId}
            >
              {#each categories as cat (cat.id)}
                <option value={cat.id}>{cat.name_en} · {cat.name_ar}</option>
              {/each}
            </select>
          </div>

          <div class="flex flex-col gap-1.5">
            <label class="text-xs text-muted-foreground">Related Product (Optional)</label>
            <select
              class="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
              bind:value={productSlug}
            >
              <option value="">None (Corporate / General)</option>
              <option value="orbis">Orbis</option>
              <option value="authen">Authen</option>
              <option value="safar">Safar</option>
              <option value="pharsy">Pharsy</option>
              <option value="mlivent">Mlivent</option>
              <option value="painfx">PainFX</option>
              <option value="malak-box">Malak Box</option>
            </select>
          </div>

          <label class="flex items-center gap-2 pt-1 text-sm cursor-pointer">
            <input type="checkbox" bind:checked={featured} class="rounded border-border" />
            <span>Feature on Media Center Hero</span>
          </label>
        </div>

        <div class="rounded-lg border border-border/60 bg-card/40 p-4 flex flex-col gap-3">
          <h3 class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <UserCheck size={13} />
            Authors & Reviewers (Employees)
          </h3>
          <div class="flex flex-col gap-1.5">
            <label class="text-xs text-muted-foreground">Author</label>
            <select
              class="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
              bind:value={authorEmployeeId}
            >
              <option value="">Unassigned</option>
              {#each employees as emp (emp.id)}
                <option value={emp.id}>{emp.first_name} {emp.last_name} — {emp.job_title}</option>
              {/each}
            </select>
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-xs text-muted-foreground">Editorial Reviewer</label>
            <select
              class="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
              bind:value={reviewerEmployeeId}
            >
              <option value="">Unassigned</option>
              {#each employees as emp (emp.id)}
                <option value={emp.id}>{emp.first_name} {emp.last_name} — {emp.job_title}</option>
              {/each}
            </select>
          </div>
        </div>

        <div class="rounded-lg border border-border/60 bg-card/40 p-4 flex flex-col gap-3">
          <h3 class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <TagIcon size={13} />
            Tags & Media
          </h3>
          <div class="flex flex-wrap gap-1.5">
            {#each tags as tag (tag.id)}
              {@const active = selectedTagIds.includes(tag.id)}
              <button
                type="button"
                onclick={() => toggleTag(tag.id)}
                class="rounded-full border px-2.5 py-0.5 text-xs transition-colors {active
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border/70 text-muted-foreground hover:border-border'}"
              >
                {tag.name_en}
              </button>
            {/each}
          </div>

          <div class="flex flex-col gap-1.5">
            <div class="flex items-center justify-between gap-2">
              <label for="cover-asset-select" class="text-xs text-muted-foreground">Cover Media Asset</label>
              <label class="inline-flex cursor-pointer items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] font-medium hover:bg-muted">
                <Upload size={11} />
                {uploadCoverMutation.isPending ? "Uploading..." : "Upload to R2"}
                <input
                  type="file"
                  accept="image/*"
                  class="sr-only"
                  disabled={uploadCoverMutation.isPending}
                  onchange={handleCoverUpload}
                />
              </label>
            </div>
            <select
              id="cover-asset-select"
              class="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
              bind:value={coverAssetId}
            >
              <option value="">None</option>
              {#each assets as asset (asset.id)}
                <option value={asset.id}>{asset.title_en} ({asset.kind})</option>
              {/each}
            </select>
            {#if ogImageUrl}
              <img
                src={ogImageUrl}
                alt="Cover preview"
                class="mt-1 h-28 w-full rounded-md border border-border object-cover"
              />
            {/if}
          </div>

          <div class="flex flex-col gap-1.5">
            <label class="text-xs text-muted-foreground">Video URL (Optional)</label>
            <Input
              value={videoUrl}
              dir="ltr"
              placeholder="https://..."
              oninput={(e) => (videoUrl = e.currentTarget.value)}
            />
          </div>

          {#if postType === "event"}
            <div class="flex flex-col gap-1.5">
              <label class="flex items-center gap-1 text-xs text-muted-foreground">
                <Calendar size={12} />
                Event Location
              </label>
              <Input
                value={eventLocation}
                placeholder="Riyadh / Virtual Keynote"
                oninput={(e) => (eventLocation = e.currentTarget.value)}
              />
            </div>
          {/if}
        </div>

        <div class="rounded-lg border border-border/60 bg-card/40 p-4 flex flex-col gap-3">
          <h3 class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Sparkles size={13} />
            SEO & Open Graph
          </h3>
          <Input
            value={activeLang === "en" ? seoTitleEn : seoTitleAr}
            placeholder="SEO Meta Title override"
            oninput={(e) => {
              if (activeLang === "en") seoTitleEn = e.currentTarget.value;
              else seoTitleAr = e.currentTarget.value;
            }}
          />
          <Textarea
            rows={2}
            value={activeLang === "en" ? seoDescriptionEn : seoDescriptionAr}
            placeholder="Open Graph & Search description..."
            oninput={(e) => {
              if (activeLang === "en") seoDescriptionEn = e.currentTarget.value;
              else seoDescriptionAr = e.currentTarget.value;
            }}
          />
          <Input
            value={ogImageUrl}
            dir="ltr"
            placeholder="OG Image URL (/brand/mulverse-og.png)"
            oninput={(e) => (ogImageUrl = e.currentTarget.value)}
          />
          <div class="rounded-md border border-border/60 bg-background p-3 text-xs space-y-1">
            <div class="font-mono text-[10px] text-primary">OG PREVIEW · mulverse.com</div>
            <div class="font-semibold line-clamp-1">
              {(activeLang === "en" ? seoTitleEn || titleEn : seoTitleAr || titleAr) || "Article Title"}
            </div>
            <div class="text-muted-foreground line-clamp-2">
              {(activeLang === "en"
                ? seoDescriptionEn || excerptEn
                : seoDescriptionAr || excerptAr) || "Article summary will appear here for search engines and social shares."}
            </div>
          </div>
          <Input
            value={changeSummary}
            placeholder="Revision note (optional)"
            oninput={(e) => (changeSummary = e.currentTarget.value)}
          />
        </div>
      </aside>
    </div>
  {/if}
</div>
