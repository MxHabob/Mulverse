<script lang="ts">
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import { getContext } from "svelte";
import {
  Image,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from "@lucide/svelte";
import type { MediaAsset } from "@mulverse/sdk";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Button } from "@mulverse/ui/components/ui/button";
import { Checkbox } from "@mulverse/ui/components/ui/checkbox";
import { Input } from "@mulverse/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@mulverse/ui/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@mulverse/ui/components/ui/sheet";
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
import * as m from "#lib/paraglide/messages.js";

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

const kindItems = $derived([
  { value: "image", label: m.media_kind_image() },
  { value: "video", label: m.media_kind_video() },
  { value: "logo", label: m.media_kind_logo() },
  { value: "document", label: m.media_kind_document() },
]);

const pressCategoryItems = $derived([
  { value: "logo", label: m.media_kind_logo() },
  { value: "brand_guideline", label: m.media_press_brand_guideline() },
  { value: "product_shot", label: m.media_press_product_shot() },
  { value: "leadership", label: m.media_press_leadership() },
  { value: "video", label: m.media_press_video() },
]);

async function createAsset(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  if (!titleEn.trim() || !url.trim()) {
    dashboard.notify(m.media_notify_required(), "error");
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
    dashboard.notify(m.media_notify_added(), "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : m.media_notify_add_failed(),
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
      err instanceof Error ? err.message : m.media_notify_update_failed(),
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
    dashboard.notify(m.media_notify_uploaded(), "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : m.media_notify_upload_failed(),
      "error",
    );
  } finally {
    input.value = "";
  }
}

async function deleteAsset(id: string): Promise<void> {
  try {
    await deleteAssetMutation.mutateAsync(id);
    dashboard.notify(m.media_notify_deleted(), "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : m.media_notify_delete_failed(),
      "error",
    );
  }
}
</script>

<div class="flex flex-col gap-5">
  <div class="flex flex-wrap items-center justify-end gap-2">
    <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted">
      <Upload size={14} />
      {uploadToR2Mutation.isPending ? m.media_uploading() : m.media_upload_r2()}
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
      {m.media_register_asset()}
    </Button>
  </div>

  {#if loading}
    <div class="py-12 text-center text-sm text-muted-foreground">{m.media_loading()}</div>
  {:else if assets.length === 0}
    <div class="rounded-lg border border-dashed border-border/70 p-10 text-center text-sm text-muted-foreground">
      {m.media_empty()}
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
                <Badge variant="secondary" class="gap-1 text-[11px]">
                  <Sparkles size={10} />
                  {m.media_press_kit_badge()}
                </Badge>
              {/if}
            </div>
            <div class="font-medium">{asset.title_en}</div>
            <div class="truncate font-mono text-xs text-muted-foreground">{asset.url}</div>
          </div>
          <div class="flex items-center justify-between gap-2 border-t border-border/50 pt-3">
            <Button variant="outline" size="xs" onclick={() => togglePressKit(asset)}>
              {asset.is_press_asset ? m.media_remove_press_kit() : m.media_add_press_kit()}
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

<Sheet bind:open={showCreate}>
  <SheetContent side="end" class="flex max-w-lg flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.media_register_asset()}</SheetTitle>
      <Button variant="ghost" size="icon-sm" aria-label={m.dashboard_close_dialog()} onclick={() => (showCreate = false)}>
        <X size={16} />
      </Button>
    </SheetHeader>
    <form onsubmit={createAsset} class="flex min-h-0 flex-1 flex-col">
      <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
        <Input placeholder={m.media_title_en()} bind:value={titleEn} required />
        <Input placeholder={m.media_title_ar()} dir="rtl" bind:value={titleAr} />
        <Input placeholder={m.media_url_placeholder()} dir="ltr" bind:value={url} required />
        <Input placeholder={m.media_alt_en()} bind:value={altEn} />
        <Select type="single" items={kindItems} bind:value={kind}>
          <SelectTrigger class="h-9 w-full text-sm">
            {kindItems.find((i) => i.value === kind)?.label ?? m.media_kind_image()}
          </SelectTrigger>
          <SelectContent>
            {#each kindItems as item (item.value)}
              <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
            {/each}
          </SelectContent>
        </Select>
        <Input placeholder={m.media_mime_placeholder()} bind:value={mimeType} />
        <label class="flex items-center gap-2 text-sm">
          <Checkbox bind:checked={isPressAsset} />
          {m.media_include_press_kit()}
        </label>
        {#if isPressAsset}
          <Select type="single" items={pressCategoryItems} bind:value={pressCategory}>
            <SelectTrigger class="h-9 w-full text-sm">
              {pressCategoryItems.find((i) => i.value === pressCategory)?.label ?? m.media_press_product_shot()}
            </SelectTrigger>
            <SelectContent>
              {#each pressCategoryItems as item (item.value)}
                <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
              {/each}
            </SelectContent>
          </Select>
        {/if}
      </div>
      <div class="flex shrink-0 items-center justify-end gap-2 border-t border-border px-4 py-3">
        <Button type="button" variant="ghost" size="sm" onclick={() => (showCreate = false)}>{m.dashboard_cancel()}</Button>
        <Button type="submit" size="sm" loading={createAssetMutation.isPending}>{m.media_save_asset()}</Button>
      </div>
    </form>
  </SheetContent>
</Sheet>
