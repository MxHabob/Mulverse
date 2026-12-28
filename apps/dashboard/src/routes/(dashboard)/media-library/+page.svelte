<script lang="ts">
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import { getContext } from "svelte";
import { Image, Plus, Sparkles, Trash2, Upload, Video } from "@lucide/svelte";
import type { MediaAsset } from "@mulverse/sdk";
import { Button } from "@mulverse/ui/components/ui/button";
import { Input } from "@mulverse/ui/components/ui/input";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
} from "#lib/core/dashboard-context.js";
import {
  createMediaAssetMutationOptions,
  deleteMediaAssetMutationOptions,
  mediaAssetsQueryOptions,
  updateMediaAssetMutationOptions,
} from "#lib/queries.js";
import { uploadMediaToR2 } from "#lib/storage/r2-upload.js";

const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
const queryClient = useQueryClient();

const assetsQuery = createQuery(() => mediaAssetsQueryOptions());
const createAssetMutation = createMutation(() =>
  createMediaAssetMutationOptions(queryClient),
);
const updateAssetMutation = createMutation(() =>
  updateMediaAssetMutationOptions(queryClient),
);
const deleteAssetMutation = createMutation(() =>
  deleteMediaAssetMutationOptions(queryClient),
);
const uploadToR2Mutation = createMutation(() => ({
  mutationFn: (file: File) => uploadMediaToR2(file, "media-library"),
  onSuccess: () => {
    void queryClient.invalidateQueries({
      queryKey: ["dashboard", "media-assets"],
    });
  },
}));

const assets = $derived(assetsQuery.data ?? []);
const loading = $derived(assetsQuery.isPending);

let showCreate = $state(false);
let titleEn = $state("");
let titleAr = $state("");
let kind = $state("image");
let mimeType = $state("image/png");
let url = $state("");
let altEn = $state("");
let isPressAsset = $state(true);
let pressCategory = $state("product_shot");

async function createAsset(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  if (!titleEn.trim() || !url.trim()) {
    dashboard.notify("Title and URL are required.", "error");
    return;
  }
  try {
    await createAssetMutation.mutateAsync({
      title_en: titleEn.trim(),
      title_ar: titleAr.trim() || titleEn.trim(),
      alt_en: altEn.trim() || null,
      kind,
      mime_type: mimeType.trim() || "image/png",
      url: url.trim(),
      is_press_asset: isPressAsset,
      press_category: isPressAsset ? pressCategory : null,
    });
    titleEn = "";
    titleAr = "";
    url = "";
    altEn = "";
    showCreate = false;
    dashboard.notify("Media asset added.", "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : "Failed to create media asset.",
      "error",
    );
  }
}

async function togglePressKit(asset: MediaAsset): Promise<void> {
  try {
    await updateAssetMutation.mutateAsync({
      id: asset.id,
      input: {
        is_press_asset: !asset.is_press_asset,
        press_category: !asset.is_press_asset
          ? asset.press_category || "product_shot"
          : null,
      },
    });
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : "Failed to update asset.",
      "error",
    );
  }
}

async function handleR2Upload(event: Event): Promise<void> {
  const input = event.currentTarget as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    const asset = await uploadToR2Mutation.mutateAsync(file);
    url = asset.url;
    mimeType = asset.mime_type;
    if (!titleEn.trim()) titleEn = asset.title_en;
    if (!titleAr.trim()) titleAr = asset.title_ar;
    dashboard.notify("Uploaded to Cloudflare R2.", "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : "Failed to upload file to R2.",
      "error",
    );
  } finally {
    input.value = "";
  }
}

async function deleteAsset(id: string): Promise<void> {
  try {
    await deleteAssetMutation.mutateAsync(id);
    dashboard.notify("Asset deleted.", "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : "Failed to delete asset.",
      "error",
    );
  }
}
</script>

<div class="flex flex-col gap-6">
  <div class="flex flex-wrap items-center justify-between gap-4">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">Media Library & Press Kit</h1>
      <p class="text-sm text-muted-foreground">
        Register official logos, product screenshots, videos, and press kit assets.
      </p>
    </div>
    <div class="flex items-center gap-2">
      <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted">
        <Upload size={14} />
        {uploadToR2Mutation.isPending ? "Uploading..." : "Upload to R2"}
        <input
          type="file"
          accept="image/*,video/*,.svg,.pdf"
          class="hidden"
          disabled={uploadToR2Mutation.isPending}
          onchange={handleR2Upload}
        />
      </label>
      <Button size="sm" onclick={() => (showCreate = !showCreate)} class="gap-1.5">
        <Plus size={14} />
        Register Media Asset
      </Button>
    </div>
  </div>

  {#if showCreate}
    <form
      onsubmit={createAsset}
      class="grid grid-cols-1 gap-3 rounded-lg border border-border/70 bg-card/50 p-4 sm:grid-cols-2"
    >
      <Input placeholder="Title (EN)" bind:value={titleEn} required />
      <Input placeholder="العنوان (AR)" dir="rtl" bind:value={titleAr} />
      <Input placeholder="R2 Asset URL (https://...)" dir="ltr" bind:value={url} required />
      <Input placeholder="Alt text (EN)" bind:value={altEn} />
      <select class="h-9 rounded-md border border-input bg-background px-2.5 text-sm" bind:value={kind}>
        <option value="image">Image</option>
        <option value="video">Video</option>
        <option value="logo">Official Logo</option>
        <option value="document">Brand Document</option>
      </select>
      <Input placeholder="MIME Type (image/svg+xml, image/png, video/mp4)" bind:value={mimeType} />
      <label class="flex items-center gap-2 text-sm">
        <input type="checkbox" bind:checked={isPressAsset} />
        Include in Public Press Kit
      </label>
      {#if isPressAsset}
        <select class="h-9 rounded-md border border-input bg-background px-2.5 text-sm" bind:value={pressCategory}>
          <option value="logo">Official Logo</option>
          <option value="brand_guideline">Brand Guideline</option>
          <option value="product_shot">Product Shot</option>
          <option value="leadership">Leadership</option>
          <option value="video">Official Video</option>
        </select>
      {/if}
      <div class="sm:col-span-2 flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onclick={() => (showCreate = false)}>Cancel</Button>
        <Button type="submit" size="sm" loading={createAssetMutation.isPending}>Save Asset</Button>
      </div>
    </form>
  {/if}

  {#if loading}
    <div class="py-12 text-center text-sm text-muted-foreground">Loading media assets...</div>
  {:else if assets.length === 0}
    <div class="rounded-lg border border-dashed border-border/70 p-10 text-center text-sm text-muted-foreground">
      No media assets registered yet.
    </div>
  {:else}
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {#each assets as asset (asset.id)}
        <div class="flex flex-col justify-between gap-3 rounded-lg border border-border/60 bg-card/40 p-4">
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="flex items-center gap-1.5 font-mono text-xs uppercase text-muted-foreground">
                {#if asset.kind === "video"}
                  <Video size={13} />
                {:else}
                  <Image size={13} />
                {/if}
                {asset.kind}
              </span>
              {#if asset.is_press_asset}
                <span class="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">
                  <Sparkles size={10} />
                  Press Kit
                </span>
              {/if}
            </div>
            <div class="font-medium">{asset.title_en}</div>
            <div class="truncate font-mono text-xs text-muted-foreground">{asset.url}</div>
          </div>
          <div class="flex items-center justify-between gap-2 border-t border-border/50 pt-3">
            <Button variant="outline" size="xs" onclick={() => togglePressKit(asset)}>
              {asset.is_press_asset ? "Remove from Press Kit" : "Add to Press Kit"}
            </Button>
            <Button variant="ghost" size="icon-xs" onclick={() => deleteAsset(asset.id)}>
              <Trash2 size={13} />
            </Button>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>
