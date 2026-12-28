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
  Bold,
  Code,
  Eye,
  FileText,
  Globe,
  Heading2,
  Heading3,
  History,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTree,
  Minus,
  PenLine,
  Quote,
  Save,
  Send,
  Settings2,
  Sparkles,
  Upload,
  X,
} from "@lucide/svelte";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Button } from "@mulverse/ui/components/ui/button";
import { Input } from "@mulverse/ui/components/ui/input";
import { Textarea } from "@mulverse/ui/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@mulverse/ui/components/ui/tooltip";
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
import { uploadMediaToR2 } from "#lib/storage/r2-upload.js";
import * as m from "./compat/messages.ts";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "./compat/select.ts";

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

const createPostMutation = createMutation(() =>
  createEditorialPostMutationOptions(queryClient),
);
const updatePostMutation = createMutation(() =>
  updateEditorialPostMutationOptions(queryClient),
);

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (!item?.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

const categories = $derived(dedupeById(categoriesQuery.data ?? []));
const tags = $derived(dedupeById(tagsQuery.data ?? []));
const employees = $derived(dedupeById(employeesQuery.data ?? []));
const assets = $derived(dedupeById(assetsQuery.data ?? []));
const revisions = $derived(dedupeById(revisionsQuery.data ?? []));

const loading = $derived(
  categoriesQuery.isPending || (Boolean(postId) && postQuery.isPending),
);
const saving = $derived(
  createPostMutation.isPending || updatePostMutation.isPending,
);

type RailPanel = "blocks" | "outline" | "media" | "seo" | "history" | null;
let activeRailPanel = $state<RailPanel>("blocks");
let isPropertiesOpen = $state(true);
let studioMode = $state<"write" | "preview">("write");
let activeLang = $state<"ar" | "en">("ar");
let isDirty = $state(false);
let hydratedPostId = $state("");
let bodyTextarea = $state<HTMLTextAreaElement | null>(null);

// Form fields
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
let bodyEn = $state("");
let bodyAr = $state("");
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

function blocksJsonToMarkdown(raw: string | undefined | null): string {
  if (!raw || !raw.trim()) return "";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("[")) return raw;
  try {
    const parsed = JSON.parse(raw) as Array<Record<string, unknown>>;
    if (!Array.isArray(parsed)) return raw;
    return parsed
      .map((b) => {
        switch (b.type) {
          case "heading":
            return `${"#".repeat(Number(b.level) || 2)} ${String(b.text ?? "")}`;
          case "quote":
            return b.attribution
              ? `> ${String(b.text ?? "")}\n> — ${String(b.attribution)}`
              : `> ${String(b.text ?? "")}`;
          case "callout":
            return `> **${String(b.title || "")}:** ${String(b.text ?? "")}`;
          case "code":
            return `\`\`\`${String(b.language || "")}\n${String(b.code ?? "")}\n\`\`\``;
          case "image":
            return `![${String(b.alt || "")}](${String(b.url ?? "")})`;
          case "divider":
            return "---";
          default:
            return String(b.text ?? b.url ?? "");
        }
      })
      .filter(Boolean)
      .join("\n\n");
  } catch {
    return raw;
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
    bodyEn = blocksJsonToMarkdown(post.body_json_en);
    bodyAr = blocksJsonToMarkdown(post.body_json_ar);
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
    isDirty = false;
  }
});

const uploadCoverMutation = createMutation(() => ({
  mutationFn: (file: File) => uploadMediaToR2(file, "editorial"),
  onSuccess: (asset) => {
    coverAssetId = asset.id;
    ogImageUrl = asset.url;
    isDirty = true;
    void queryClient.invalidateQueries({
      queryKey: ["dashboard", "media-assets"],
    });
    dashboard.notify(m.editorial_msg_cover_updated(), "success");
  },
  onError: (err: unknown) => {
    dashboard.notify(
      err instanceof Error ? err.message : m.editorial_err_upload(),
      "error",
    );
  },
}));

const uploadInlineImageMutation = createMutation(() => ({
  mutationFn: (file: File) => uploadMediaToR2(file, "editorial"),
  onSuccess: (asset) => {
    void queryClient.invalidateQueries({
      queryKey: ["dashboard", "media-assets"],
    });
    const alt = activeLang === "ar" ? asset.title_ar : asset.title_en;
    insertMarkdownSnippet(`\n![${alt}](${asset.url})\n`);
    dashboard.notify(m.editorial_msg_image_inserted(), "success");
  },
  onError: (err: unknown) => {
    dashboard.notify(
      err instanceof Error ? err.message : m.editorial_err_upload(),
      "error",
    );
  },
}));

function handleFileInput(
  event: Event,
  mutate: (file: File) => void,
): void {
  const input = event.currentTarget as HTMLInputElement;
  const file = input.files?.[0];
  if (file) {
    mutate(file);
    input.value = "";
  }
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function toggleTag(id: string): void {
  isDirty = true;
  selectedTagIds = selectedTagIds.includes(id)
    ? selectedTagIds.filter((t) => t !== id)
    : [...selectedTagIds, id];
}

function toggleRail(panel: Exclude<RailPanel, null>): void {
  activeRailPanel = activeRailPanel === panel ? null : panel;
}

const activeBody = $derived(activeLang === "ar" ? bodyAr : bodyEn);
function setActiveBody(val: string): void {
  isDirty = true;
  if (activeLang === "ar") bodyAr = val;
  else bodyEn = val;
}

function insertMarkdownSnippet(
  snippet: string,
  wrapSelected?: [string, string],
): void {
  const el = bodyTextarea;
  const current = activeBody;
  if (!el) {
    setActiveBody(current ? `${current}\n\n${snippet.trim()}` : snippet.trim());
    return;
  }
  const start = el.selectionStart ?? current.length;
  const end = el.selectionEnd ?? current.length;
  const selected = current.slice(start, end);

  let nextText: string;
  let nextCursor: number;
  if (wrapSelected && selected) {
    const wrapped = `${wrapSelected[0]}${selected}${wrapSelected[1]}`;
    nextText = current.slice(0, start) + wrapped + current.slice(end);
    nextCursor = start + wrapped.length;
  } else {
    nextText = current.slice(0, start) + snippet + current.slice(end);
    nextCursor = start + snippet.length;
  }

  setActiveBody(nextText);
  queueMicrotask(() => {
    el.focus();
    el.setSelectionRange(nextCursor, nextCursor);
  });
}

const outlineHeadings = $derived.by(() =>
  activeBody
    .split("\n")
    .map((line, idx) => {
      const match = line.trim().match(/^(#{1,3})\s+(.+)$/);
      if (!match) return null;
      return {
        key: `${idx}-${match[2]}`,
        level: match[1].length,
        text: match[2],
      };
    })
    .filter((item): item is { key: string; level: number; text: string } =>
      Boolean(item),
    ),
);

const wordCount = $derived.by(() => {
  const text = activeBody.trim();
  return text ? text.split(/\s+/).length : 0;
});
const charCount = $derived(activeBody.length);
const readingMinutes = $derived(Math.max(1, Math.ceil(wordCount / 200)));

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatInlineMarkdown(raw: string): string {
  let out = escapeHtml(raw);
  out = out.replace(
    /!\[([^\]]*)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g,
    '<img src="$2" alt="$1" class="my-4 w-full rounded-xl object-cover" />',
  );
  out = out.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g,
    '<a href="$2" class="underline underline-offset-4" target="_blank" rel="noopener noreferrer">$1</a>',
  );
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  out = out.replace(
    /`([^`]+)`/g,
    '<code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.875em]">$1</code>',
  );
  return out;
}

function renderMarkdownPreview(md: string): string {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let inCode = false;
  let codeLines: string[] = [];
  let listType: "ul" | "ol" | null = null;

  const closeList = () => {
    if (listType) {
      out.push(`</${listType}>`);
      listType = null;
    }
  };

  for (const line of lines) {
    if (line.trimStart().startsWith("```")) {
      closeList();
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        out.push(
          `<pre class="my-4 overflow-x-auto rounded-lg bg-zinc-950 p-4 font-mono text-xs text-zinc-100" dir="ltr"><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`,
        );
        inCode = false;
      }
      continue;
    }
    if (inCode) {
      codeLines.push(line);
      continue;
    }
    const trimmed = line.trim();
    if (!trimmed) {
      closeList();
      continue;
    }
    if (/^---+$/.test(trimmed)) {
      closeList();
      out.push('<hr class="my-6 border-border" />');
      continue;
    }
    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      closeList();
      const lvl = heading[1].length;
      const text = formatInlineMarkdown(heading[2]);
      out.push(
        lvl <= 2
          ? `<h2 class="pt-4 text-2xl font-semibold tracking-tight">${text}</h2>`
          : `<h3 class="pt-2 text-lg font-semibold tracking-tight">${text}</h3>`,
      );
      continue;
    }
    if (trimmed.startsWith("> ")) {
      closeList();
      out.push(
        `<blockquote class="my-4 border-s-2 border-primary ps-4 italic opacity-85">${formatInlineMarkdown(trimmed.slice(2))}</blockquote>`,
      );
      continue;
    }
    if (/^[-*]\s+/.test(trimmed)) {
      if (listType !== "ul") {
        closeList();
        listType = "ul";
        out.push('<ul class="my-3 list-disc space-y-1.5 ps-6">');
      }
      out.push(`<li>${formatInlineMarkdown(trimmed.replace(/^[-*]\s+/, ""))}</li>`);
      continue;
    }
    if (/^\d+\.\s+/.test(trimmed)) {
      if (listType !== "ol") {
        closeList();
        listType = "ol";
        out.push('<ol class="my-3 list-decimal space-y-1.5 ps-6">');
      }
      out.push(`<li>${formatInlineMarkdown(trimmed.replace(/^\d+\.\s+/, ""))}</li>`);
      continue;
    }
    closeList();
    out.push(`<p class="my-3 leading-7">${formatInlineMarkdown(trimmed)}</p>`);
  }
  closeList();
  return out.join("\n");
}

const postTypeOptions = $derived([
  { value: "article", label: m.editorial_type_article() },
  { value: "announcement", label: m.editorial_type_announcement() },
  { value: "research", label: m.editorial_type_research() },
  { value: "engineering", label: m.editorial_type_engineering() },
  { value: "event", label: m.editorial_type_event() },
  { value: "case_study", label: m.editorial_type_case_study() },
]);

const statusOptions = $derived([
  { value: "draft", label: m.editorial_status_draft() },
  { value: "in_review", label: m.editorial_status_review() },
  { value: "published", label: m.editorial_status_published() },
  { value: "archived", label: m.editorial_status_archived() },
]);

const selectedCategoryLabel = $derived(
  categories.find((c) => c.id === categoryId)?.name_en ?? "",
);
const selectedAuthorLabel = $derived.by(() => {
  const emp = employees.find((e) => e.id === authorEmployeeId);
  return emp
    ? `${emp.first_name} ${emp.last_name}`
    : m.editorial_prop_unassigned();
});
const selectedReviewerLabel = $derived.by(() => {
  const emp = employees.find((e) => e.id === reviewerEmployeeId);
  return emp
    ? `${emp.first_name} ${emp.last_name}`
    : m.editorial_prop_unassigned();
});

async function savePost(nextStatus?: string): Promise<void> {
  const effectiveTitleEn = titleEn.trim() || titleAr.trim();
  if (!effectiveTitleEn) {
    dashboard.notify(m.editorial_err_title(), "error");
    return;
  }
  const finalSlug =
    slug.trim() || slugify(effectiveTitleEn) || `post-${Date.now()}`;
  if (!categoryId) {
    dashboard.notify(m.editorial_err_category(), "error");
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
      title_en: effectiveTitleEn,
      title_ar: titleAr.trim() || effectiveTitleEn,
      subtitle_en: subtitleEn.trim() || null,
      subtitle_ar: subtitleAr.trim() || null,
      excerpt_en: excerptEn.trim() || null,
      excerpt_ar: excerptAr.trim() || null,
      body_json_en: bodyEn.trim() || bodyAr.trim(),
      body_json_ar: bodyAr.trim() || bodyEn.trim(),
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
      isDirty = false;
      dashboard.notify(m.editorial_msg_saved(), "success");
    } else {
      const created = await createPostMutation.mutateAsync(payload);
      isDirty = false;
      dashboard.notify(m.editorial_msg_created(), "success");
      await goto(`/editorial/${created.id}`);
    }
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : m.editorial_err_save(),
      "error",
    );
  }
}
</script>

<svelte:head>
  <title>
    {(activeLang === "ar" ? titleAr || titleEn : titleEn || titleAr) || m.editorial_untitled()} · Mulverse
  </title>
</svelte:head>

<TooltipProvider delayDuration={200}>
  {#if loading}
    <div class="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
      {m.editorial_loading()}
    </div>
  {:else}
    <!-- Top Context Toolbar -->
    <header class="studio-toolbar">
      <div class="flex min-w-0 items-center gap-2.5">
        <Button
          variant="ghost"
          size="icon-sm"
          href="/editorial"
          aria-label={m.common_td_back_to_editor()}
        >
          <ArrowLeft size={15} />
        </Button>
        <div class="h-4 w-px bg-border"></div>
        <span class="truncate text-sm font-medium">
          {(activeLang === "ar" ? titleAr || titleEn : titleEn || titleAr) ||
            m.editorial_untitled()}
        </span>
        <Badge variant="outline" class="font-mono text-[10px] uppercase">
          {status}
        </Badge>
      </div>

      <!-- Center Formatting & Mode Controls -->
      <div class="hidden items-center gap-1 md:flex">
        <div class="flex items-center gap-0.5 rounded-md border border-border bg-muted/50 p-0.5">
          <Button
            variant={activeLang === "ar" ? "secondary" : "ghost"}
            size="xs"
            onclick={() => (activeLang = "ar")}
          >
            {m.editorial_lang_ar()}
          </Button>
          <Button
            variant={activeLang === "en" ? "secondary" : "ghost"}
            size="xs"
            onclick={() => (activeLang = "en")}
          >
            {m.editorial_lang_en()}
          </Button>
        </div>

        <div class="mx-1.5 h-4 w-px bg-border"></div>

        {#if studioMode === "write"}
          {#each [
            { label: m.editorial_elem_h2(), icon: Heading2, fn: () => insertMarkdownSnippet("\n## ") },
            { label: m.editorial_elem_h3(), icon: Heading3, fn: () => insertMarkdownSnippet("\n### ") },
            { label: "B", icon: Bold, fn: () => insertMarkdownSnippet("**text**", ["**", "**"]) },
            { label: "I", icon: Italic, fn: () => insertMarkdownSnippet("*text*", ["*", "*"]) },
            { label: m.editorial_elem_quote(), icon: Quote, fn: () => insertMarkdownSnippet("\n> ") },
            { label: m.editorial_elem_list(), icon: List, fn: () => insertMarkdownSnippet("\n- ") },
            { label: m.editorial_elem_olist(), icon: ListOrdered, fn: () => insertMarkdownSnippet("\n1. ") },
            { label: m.editorial_elem_code(), icon: Code, fn: () => insertMarkdownSnippet("\n```ts\n\n```\n") },
            { label: m.editorial_elem_link(), icon: Link2, fn: () => insertMarkdownSnippet("[title](https://)") },
          ] as tool (tool.label)}
            {@const ToolIcon = tool.icon}
            <Tooltip>
              <TooltipTrigger>
                <Button variant="ghost" size="icon-xs" onclick={tool.fn} aria-label={tool.label}>
                  <ToolIcon size={14} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{tool.label}</TooltipContent>
            </Tooltip>
          {/each}
          <Tooltip>
            <TooltipTrigger>
              <label class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                <ImageIcon size={14} />
                <input
                  type="file"
                  accept="image/*"
                  class="hidden"
                  onchange={(e) => handleFileInput(e, (f) => uploadInlineImageMutation.mutate(f))}
                />
              </label>
            </TooltipTrigger>
            <TooltipContent>{m.editorial_upload_r2()}</TooltipContent>
          </Tooltip>
        {/if}

        <div class="mx-1.5 h-4 w-px bg-border"></div>

        <div class="flex items-center gap-0.5 rounded-md border border-border bg-muted/50 p-0.5">
          <Button
            variant={studioMode === "write" ? "secondary" : "ghost"}
            size="xs"
            class="gap-1"
            onclick={() => (studioMode = "write")}
          >
            <PenLine size={12} />
            {m.editorial_mode_write()}
          </Button>
          <Button
            variant={studioMode === "preview" ? "secondary" : "ghost"}
            size="xs"
            class="gap-1"
            onclick={() => (studioMode = "preview")}
          >
            <Eye size={12} />
            {m.editorial_mode_preview()}
          </Button>
        </div>
      </div>

      <!-- Right Actions -->
      <div class="flex items-center gap-2">
        <Button
          variant={isPropertiesOpen ? "secondary" : "ghost"}
          size="icon-sm"
          onclick={() => (isPropertiesOpen = !isPropertiesOpen)}
          aria-label={m.editorial_properties_title()}
        >
          <Settings2 size={15} />
        </Button>
        <Button
          variant="outline"
          size="sm"
          loading={saving}
          onclick={() => void savePost("draft")}
          class="gap-1.5"
        >
          <Save size={13} />
          {m.editorial_btn_save()}
        </Button>
        <Button
          size="sm"
          loading={saving}
          onclick={() => void savePost("published")}
          class="gap-1.5"
        >
          <Send size={13} />
          {m.editorial_btn_publish()}
        </Button>
      </div>
    </header>

    <!-- Studio Main Body -->
    <div class="editor-main">
      <!-- Left SideRail -->
      <nav class="side-rail" aria-label={m.editorial_panel_blocks_title()}>
        {#each [
          { id: "blocks", label: m.editorial_panel_blocks(), icon: FileText },
          { id: "outline", label: m.editorial_panel_outline(), icon: ListTree },
          { id: "media", label: m.editorial_panel_media(), icon: ImageIcon },
          { id: "seo", label: m.editorial_panel_seo(), icon: Globe },
          ...(postId ? [{ id: "history", label: m.editorial_panel_history(), icon: History }] : []),
        ] as item (item.id)}
          {@const RailIcon = item.icon}
          <button
            type="button"
            class="rail-btn"
            class:active={activeRailPanel === item.id}
            onclick={() => toggleRail(item.id as Exclude<RailPanel, null>)}
          >
            <RailIcon size={19} />
            <span class="rail-label">{item.label}</span>
          </button>
        {/each}
      </nav>

      <!-- Collapsible Flyout Panel -->
      {#if activeRailPanel}
        <aside class="flyout-panel">
          <div class="flex items-center justify-between border-b border-border px-3.5 py-2.5">
            <span class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {activeRailPanel === "blocks"
                ? m.editorial_panel_blocks_title()
                : activeRailPanel === "outline"
                  ? m.editorial_panel_outline_title()
                  : activeRailPanel === "media"
                    ? m.editorial_panel_media_title()
                    : activeRailPanel === "seo"
                      ? m.editorial_panel_seo_title()
                      : m.editorial_panel_history_title()}
            </span>
            <Button variant="ghost" size="icon-xs" onclick={() => (activeRailPanel = null)}>
              <X size={14} />
            </Button>
          </div>

          <div class="flex-1 space-y-3 overflow-y-auto p-3">
            {#if activeRailPanel === "blocks"}
              <div class="grid grid-cols-2 gap-2">
                {#each [
                  { label: m.editorial_elem_h2(), icon: Heading2, snippet: "\n## " },
                  { label: m.editorial_elem_h3(), icon: Heading3, snippet: "\n### " },
                  { label: m.editorial_elem_quote(), icon: Quote, snippet: "\n> " },
                  { label: m.editorial_elem_list(), icon: List, snippet: "\n- " },
                  { label: m.editorial_elem_olist(), icon: ListOrdered, snippet: "\n1. " },
                  { label: m.editorial_elem_code(), icon: Code, snippet: "\n```ts\n\n```\n" },
                  { label: m.editorial_elem_link(), icon: Link2, snippet: "[title](https://)" },
                  { label: m.editorial_elem_divider(), icon: Minus, snippet: "\n---\n" },
                ] as el (el.label)}
                  {@const ElIcon = el.icon}
                  <button type="button" class="element-tile" onclick={() => insertMarkdownSnippet(el.snippet)}>
                    <ElIcon size={16} />
                    <span>{el.label}</span>
                  </button>
                {/each}
              </div>
            {:else if activeRailPanel === "outline"}
              {#if outlineHeadings.length === 0}
                <p class="py-6 text-center text-xs text-muted-foreground">
                  {m.editorial_outline_empty()}
                </p>
              {:else}
                <div class="space-y-1 text-xs">
                  {#each outlineHeadings as h (h.key)}
                    <div
                      class="truncate rounded px-2 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                      style="padding-inline-start: {h.level * 10}px"
                    >
                      {h.text}
                    </div>
                  {/each}
                </div>
              {/if}
            {:else if activeRailPanel === "media"}
              <label class="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/40 px-3 py-3 text-xs font-medium hover:bg-muted">
                <Upload size={14} />
                {uploadInlineImageMutation.isPending ? m.editorial_uploading_r2() : m.editorial_upload_r2()}
                <input
                  type="file"
                  accept="image/*"
                  class="hidden"
                  disabled={uploadInlineImageMutation.isPending}
                  onchange={(e) => handleFileInput(e, (f) => uploadInlineImageMutation.mutate(f))}
                />
              </label>
              <div class="space-y-2">
                {#each assets as asset (asset.id)}
                  <div class="rounded-lg border border-border/70 bg-background p-2 text-xs">
                    <div class="truncate font-medium">{asset.title_en}</div>
                    <div class="mt-1.5 flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="xs"
                        class="flex-1"
                        onclick={() => insertMarkdownSnippet(`\n![${asset.title_en}](${asset.url})\n`)}
                      >
                        {m.editorial_insert_image()}
                      </Button>
                      <Button
                        variant="ghost"
                        size="xs"
                        onclick={() => {
                          coverAssetId = asset.id;
                          ogImageUrl = asset.url;
                          isDirty = true;
                          dashboard.notify(m.editorial_msg_cover_updated(), "success");
                        }}
                      >
                        {m.editorial_set_cover()}
                      </Button>
                    </div>
                  </div>
                {/each}
              </div>
            {:else if activeRailPanel === "seo"}
              <div class="space-y-3 text-xs">
                <div>
                  <label for="seo-title-en" class="mb-1 block text-muted-foreground">{m.editorial_seo_title_en()}</label>
                  <Input id="seo-title-en" bind:value={seoTitleEn} oninput={() => (isDirty = true)} />
                </div>
                <div>
                  <label for="seo-title-ar" class="mb-1 block text-muted-foreground">{m.editorial_seo_title_ar()}</label>
                  <Input id="seo-title-ar" dir="rtl" bind:value={seoTitleAr} oninput={() => (isDirty = true)} />
                </div>
                <div>
                  <label for="seo-desc-en" class="mb-1 block text-muted-foreground">{m.editorial_seo_desc_en()}</label>
                  <Textarea id="seo-desc-en" rows={3} bind:value={seoDescriptionEn} oninput={() => (isDirty = true)} />
                </div>
                <div>
                  <label for="seo-desc-ar" class="mb-1 block text-muted-foreground">{m.editorial_seo_desc_ar()}</label>
                  <Textarea id="seo-desc-ar" dir="rtl" rows={3} bind:value={seoDescriptionAr} oninput={() => (isDirty = true)} />
                </div>
              </div>
            {:else if activeRailPanel === "history"}
              {#if revisions.length === 0}
                <p class="py-6 text-center text-xs text-muted-foreground">
                  {m.editorial_revisions_empty()}
                </p>
              {:else}
                <div class="space-y-2">
                  {#each revisions as rev (rev.id)}
                    <div class="rounded-lg border border-border/60 p-2.5 text-xs">
                      <div class="flex items-center justify-between font-mono">
                        <span class="font-semibold">v{rev.version_number}</span>
                        <span class="text-muted-foreground">{new Date(rev.created_at).toLocaleDateString()}</span>
                      </div>
                      {#if rev.change_summary}
                        <p class="mt-1 text-muted-foreground">{rev.change_summary}</p>
                      {/if}
                    </div>
                  {/each}
                </div>
              {/if}
            {/if}
          </div>
        </aside>
      {/if}

      <!-- Center Editorial Paper Canvas -->
      <main class="canvas-area">
        <div class="flex-1 overflow-y-auto px-4 py-8 sm:px-8">
          <div
            class="mx-auto w-full max-w-[780px] rounded-xl border border-border/70 bg-card p-6 shadow-sm sm:p-12"
            dir={activeLang === "ar" ? "rtl" : "ltr"}
          >
            <!-- Cover Image Banner -->
            <div class="mb-8">
              {#if ogImageUrl}
                <div class="group relative overflow-hidden rounded-xl border border-border/60">
                  <img src={ogImageUrl} alt={titleEn || titleAr || m.editorial_untitled()} class="max-h-72 w-full object-cover" />
                  <div class="absolute inset-x-0 bottom-0 flex items-center justify-end gap-2 bg-gradient-to-t from-black/70 to-transparent p-3 opacity-0 transition group-hover:opacity-100">
                    <label class="cursor-pointer rounded-md bg-white/90 px-2.5 py-1 text-xs font-medium text-black hover:bg-white">
                      {m.editorial_replace_cover()}
                      <input
                        type="file"
                        accept="image/*"
                        class="hidden"
                        onchange={(e) => handleFileInput(e, (f) => uploadCoverMutation.mutate(f))}
                      />
                    </label>
                    <Button
                      variant="secondary"
                      size="xs"
                      onclick={() => {
                        ogImageUrl = "";
                        coverAssetId = "";
                        isDirty = true;
                      }}
                    >
                      {m.editorial_remove_cover()}
                    </Button>
                  </div>
                </div>
              {:else if studioMode === "write"}
                <label class="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/25 py-5 text-xs text-muted-foreground transition hover:bg-muted/50">
                  <Upload size={14} />
                  {uploadCoverMutation.isPending ? m.editorial_uploading_r2() : m.editorial_upload_cover_r2()}
                  <input
                    type="file"
                    accept="image/*"
                    class="hidden"
                    disabled={uploadCoverMutation.isPending}
                    onchange={(e) => handleFileInput(e, (f) => uploadCoverMutation.mutate(f))}
                  />
                </label>
              {/if}
            </div>

            {#if studioMode === "write"}
              {#if activeLang === "ar"}
                <input
                  type="text"
                  bind:value={titleAr}
                  oninput={() => (isDirty = true)}
                  placeholder={m.editorial_title_placeholder()}
                  class="w-full bg-transparent text-3xl font-semibold tracking-tight outline-none placeholder:text-muted-foreground/45 sm:text-4xl"
                />
                <input
                  type="text"
                  bind:value={subtitleAr}
                  oninput={() => (isDirty = true)}
                  placeholder={m.editorial_subtitle_placeholder()}
                  class="mt-3 w-full bg-transparent text-lg text-muted-foreground outline-none placeholder:text-muted-foreground/40"
                />
                <textarea
                  rows={2}
                  bind:value={excerptAr}
                  oninput={() => (isDirty = true)}
                  placeholder={m.editorial_excerpt_placeholder()}
                  class="mt-4 w-full resize-none border-b border-border/60 bg-transparent pb-4 text-sm text-muted-foreground outline-none placeholder:text-muted-foreground/40"
                ></textarea>
              {:else}
                <input
                  type="text"
                  bind:value={titleEn}
                  oninput={() => (isDirty = true)}
                  placeholder={m.editorial_title_placeholder()}
                  class="w-full bg-transparent text-3xl font-semibold tracking-tight outline-none placeholder:text-muted-foreground/45 sm:text-4xl"
                />
                <input
                  type="text"
                  bind:value={subtitleEn}
                  oninput={() => (isDirty = true)}
                  placeholder={m.editorial_subtitle_placeholder()}
                  class="mt-3 w-full bg-transparent text-lg text-muted-foreground outline-none placeholder:text-muted-foreground/40"
                />
                <textarea
                  rows={2}
                  bind:value={excerptEn}
                  oninput={() => (isDirty = true)}
                  placeholder={m.editorial_excerpt_placeholder()}
                  class="mt-4 w-full resize-none border-b border-border/60 bg-transparent pb-4 text-sm text-muted-foreground outline-none placeholder:text-muted-foreground/40"
                ></textarea>
              {/if}

              <textarea
                bind:this={bodyTextarea}
                value={activeBody}
                oninput={(e) => setActiveBody(e.currentTarget.value)}
                rows={24}
                placeholder={m.editorial_body_placeholder()}
                class="mt-6 min-h-[480px] w-full resize-y bg-transparent text-base leading-8 outline-none placeholder:text-muted-foreground/40"
              ></textarea>
            {:else}
              <h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">
                {(activeLang === "ar" ? titleAr || titleEn : titleEn || titleAr) || m.editorial_untitled()}
              </h1>
              {#if activeLang === "ar" ? subtitleAr : subtitleEn}
                <p class="mt-3 text-lg text-muted-foreground">
                  {activeLang === "ar" ? subtitleAr : subtitleEn}
                </p>
              {/if}
              <div class="mt-8 border-t border-border/60 pt-6 text-base">
                {@html renderMarkdownPreview(activeBody)}
              </div>
            {/if}
          </div>
        </div>
      </main>

      <!-- Right Properties Inspector -->
      {#if isPropertiesOpen}
        <aside class="properties-inspector">
          <div class="flex items-center justify-between border-b border-border px-4 py-2.5">
            <span class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {m.editorial_properties_title()}
            </span>
            <Button variant="ghost" size="icon-xs" onclick={() => (isPropertiesOpen = false)}>
              <X size={14} />
            </Button>
          </div>

          <div class="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
            <div>
              <div class="mb-1 flex items-center justify-between">
                <label for="prop-slug" class="text-muted-foreground">{m.editorial_prop_slug()}</label>
                <Button
                  variant="link"
                  size="xs"
                  class="h-auto p-0 text-[11px]"
                  onclick={() => {
                    slug = slugify(titleEn || titleAr);
                    isDirty = true;
                  }}
                >
                  {m.editorial_prop_auto()}
                </Button>
              </div>
              <Input id="prop-slug" dir="ltr" bind:value={slug} oninput={() => (isDirty = true)} />
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <span class="mb-1 block text-muted-foreground">{m.editorial_prop_type()}</span>
                <Select type="single" bind:value={postType} onValueChange={() => (isDirty = true)}>
                  <SelectTrigger class="h-9 w-full text-xs">
                    {postTypeOptions.find((o) => o.value === postType)?.label ?? postType}
                  </SelectTrigger>
                  <SelectContent>
                    {#each postTypeOptions as opt (opt.value)}
                      <SelectItem value={opt.value}>{opt.label}</SelectItem>
                    {/each}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <span class="mb-1 block text-muted-foreground">{m.editorial_prop_category()}</span>
                <Select type="single" bind:value={categoryId} onValueChange={() => (isDirty = true)}>
                  <SelectTrigger class="h-9 w-full text-xs">
                    {selectedCategoryLabel}
                  </SelectTrigger>
                  <SelectContent>
                    {#each categories as cat (cat.id)}
                      <SelectItem value={cat.id}>{cat.name_en}</SelectItem>
                    {/each}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <span class="mb-1 block text-muted-foreground">{m.editorial_prop_status()}</span>
                <Select type="single" bind:value={status} onValueChange={() => (isDirty = true)}>
                  <SelectTrigger class="h-9 w-full text-xs">
                    {statusOptions.find((o) => o.value === status)?.label ?? status}
                  </SelectTrigger>
                  <SelectContent>
                    {#each statusOptions as opt (opt.value)}
                      <SelectItem value={opt.value}>{opt.label}</SelectItem>
                    {/each}
                  </SelectContent>
                </Select>
              </div>

              <div class="flex items-end pb-2">
                <label class="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" bind:checked={featured} onchange={() => (isDirty = true)} />
                  <Sparkles size={13} />
                  <span>{m.editorial_prop_featured()}</span>
                </label>
              </div>
            </div>

            <div>
              <label for="prop-product" class="mb-1 block text-muted-foreground">{m.editorial_prop_product()}</label>
              <Input id="prop-product" dir="ltr" bind:value={productSlug} oninput={() => (isDirty = true)} />
            </div>

            <div>
              <span class="mb-1 block text-muted-foreground">{m.editorial_prop_author()}</span>
              <Select type="single" bind:value={authorEmployeeId} onValueChange={() => (isDirty = true)}>
                <SelectTrigger class="h-9 w-full text-xs">
                  {selectedAuthorLabel}
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{m.editorial_prop_unassigned()}</SelectItem>
                  {#each employees as emp (emp.id)}
                    <SelectItem value={emp.id}>{emp.first_name} {emp.last_name}</SelectItem>
                  {/each}
                </SelectContent>
              </Select>
            </div>

            <div>
              <span class="mb-1 block text-muted-foreground">{m.editorial_prop_reviewer()}</span>
              <Select type="single" bind:value={reviewerEmployeeId} onValueChange={() => (isDirty = true)}>
                <SelectTrigger class="h-9 w-full text-xs">
                  {selectedReviewerLabel}
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{m.editorial_prop_unassigned()}</SelectItem>
                  {#each employees as emp (emp.id)}
                    <SelectItem value={emp.id}>{emp.first_name} {emp.last_name}</SelectItem>
                  {/each}
                </SelectContent>
              </Select>
            </div>

            <div>
              <span class="mb-1.5 block text-muted-foreground">{m.editorial_prop_tags()}</span>
              <div class="flex flex-wrap gap-1.5">
                {#each tags as tag (tag.id)}
                  <Button
                    variant={selectedTagIds.includes(tag.id) ? "secondary" : "outline"}
                    size="xs"
                    class="rounded-full text-[11px]"
                    onclick={() => toggleTag(tag.id)}
                  >
                    #{tag.name_en}
                  </Button>
                {/each}
              </div>
            </div>

            <div>
              <label for="prop-summary" class="mb-1 block text-muted-foreground">{m.editorial_prop_revision_note()}</label>
              <Input id="prop-summary" bind:value={changeSummary} placeholder={m.editorial_prop_revision_placeholder()} />
            </div>
          </div>
        </aside>
      {/if}
    </div>

    <!-- Bottom Status Bar -->
    <footer class="status-bar">
      <div class="flex items-center gap-3">
        <span>{activeLang === "ar" ? m.editorial_lang_ar() : m.editorial_lang_en()}</span>
        <span>·</span>
        <span>{studioMode === "write" ? m.editorial_mode_write() : m.editorial_mode_preview()}</span>
      </div>
      <div class="flex items-center gap-3 font-mono">
        <span>{wordCount} {m.editorial_words()}</span>
        <span>·</span>
        <span>{charCount} {m.editorial_chars()}</span>
        <span>·</span>
        <span>{readingMinutes} {m.editorial_min_read()}</span>
      </div>
      <div class="flex items-center gap-2">
        <span class={isDirty ? "text-amber-500" : "text-emerald-500"}>
          {isDirty ? m.editorial_unsaved() : m.editorial_saved()}
        </span>
      </div>
    </footer>
  {/if}
</TooltipProvider>

<style>
  .studio-toolbar {
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 0 12px;
    background: var(--color-card);
    border-bottom: 1px solid var(--color-border);
    flex-shrink: 0;
  }

  .editor-main {
    flex: 1 1 0;
    display: flex;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }

  .side-rail {
    width: 64px;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 10px 4px;
    background: var(--color-card);
    border-inline-end: 1px solid var(--color-border);
    flex-shrink: 0;
    user-select: none;
  }

  .rail-btn {
    width: 52px;
    height: 50px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    border-radius: 8px;
    color: var(--color-muted-foreground);
    transition: background 0.15s, color 0.15s;
  }

  .rail-btn:hover,
  .rail-btn.active {
    background: var(--color-accent);
    color: var(--color-foreground);
  }

  .rail-label {
    font-size: 10px;
    font-weight: 500;
    line-height: 1;
  }

  .flyout-panel {
    width: 260px;
    height: 100%;
    display: flex;
    flex-direction: column;
    background: var(--color-card);
    border-inline-end: 1px solid var(--color-border);
    flex-shrink: 0;
  }

  .element-tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 12px 8px;
    border-radius: 8px;
    border: 1px solid var(--color-border);
    background: var(--color-background);
    font-size: 11px;
    font-weight: 500;
    transition: border-color 0.15s, background 0.15s;
  }

  .element-tile:hover {
    border-color: var(--color-primary);
    background: var(--color-muted);
  }

  .canvas-area {
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: var(--color-muted);
    overflow: hidden;
  }

  .properties-inspector {
    width: 348px;
    height: 100%;
    display: flex;
    flex-direction: column;
    background: var(--color-card);
    border-inline-start: 1px solid var(--color-border);
    flex-shrink: 0;
  }

  .status-bar {
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 12px;
    background: var(--color-card);
    border-top: 1px solid var(--color-border);
    font-size: 11px;
    color: var(--color-muted-foreground);
    flex-shrink: 0;
  }

  @media (max-width: 1024px) {
    .properties-inspector {
      display: none;
    }
  }
</style>
