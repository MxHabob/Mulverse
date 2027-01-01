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

  Table,
  Table,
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
import { l } from "./compat/i18n.ts";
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
let activeRailPanel = $state<RailPanel>(null);
let isPropertiesOpen = $state(false);
let studioMode = $state<"write" | "preview">("write");
let activeLang = $state<"ar" | "en">("ar");
let isDirty = $state(false);
let hydratedPostId = $state("");

// WYSIWYG Prose Editor & Selection Range State
let editorEl = $state<HTMLDivElement | null>(null);
let savedRange = $state<Range | null>(null);
let bubbleMenu = $state<{ visible: boolean; x: number; y: number }>({
  visible: false,
  x: 0,
  y: 0,
});
let syncedEditorKey = "";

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
    syncedEditorKey = "";
    isDirty = false;
  }
});

const activeBody = $derived(activeLang === "ar" ? bodyAr : bodyEn);
function setActiveBody(val: string): void {
  isDirty = true;
  if (activeLang === "ar") bodyAr = val;
  else bodyEn = val;
}

// ── Markdown <-> WYSIWYG HTML ────────────────────────────────────────────────

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function isVideoMediaUrl(url: string): boolean {
  const clean = url.split(/[?#]/)[0]?.toLowerCase() ?? "";
  return (
    clean.endsWith(".mp4") ||
    clean.endsWith(".webm") ||
    clean.endsWith(".mov") ||
    clean.endsWith(".m4v")
  );
}

function renderEditorMediaHtml(url: string, alt: string): string {
  const safeUrl = escapeHtml(url);
  const safeAlt = escapeHtml(alt);
  if (isVideoMediaUrl(url)) {
    return `<video src="${safeUrl}" aria-label="${safeAlt}" controls autoplay loop muted playsinline class="my-3 aspect-video w-full rounded-xl object-cover"></video>`;
  }
  return `<img src="${safeUrl}" alt="${safeAlt}" />`;
}

function formatInlineMarkdown(raw: string): string {
  let out = escapeHtml(raw);
  out = out.replace(
    /!\[([^\]]*)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g,
    (_, alt: string, url: string) => renderEditorMediaHtml(url, alt),
  );
  out = out.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
  );
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  return out;
}

type TableAlignment = "left" | "center" | "right" | null;

function splitTableRow(line: string): string[] {
  const stripped = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells: string[] = [];
  let current = "";
  for (let i = 0; i < stripped.length; i++) {
    if (stripped[i] === "\\" && stripped[i + 1] === "|") {
      current += "|";
      i++;
    } else if (stripped[i] === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += stripped[i];
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseTableAlignments(line: string): TableAlignment[] | null {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return null;
  const cells = splitTableRow(trimmed);
  if (cells.length === 0) return null;
  const alignments: TableAlignment[] = [];
  for (const cell of cells) {
    if (!/^:?-{3,}:?$/.test(cell)) return null;
    if (cell.startsWith(":") && cell.endsWith(":")) {
      alignments.push("center");
    } else if (cell.endsWith(":")) {
      alignments.push("right");
    } else if (cell.startsWith(":")) {
      alignments.push("left");
    } else {
      alignments.push(null);
    }
  }
  return alignments;
}

function markdownToEditorHtml(md: string): string {
  if (!md || !md.trim()) return "";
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

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trimStart().startsWith("```")) {
      closeList();
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        out.push(
          `<pre dir="ltr"><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`,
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
    const nextAlignments =
      i + 1 < lines.length ? parseTableAlignments(lines[i + 1]) : null;
    if (trimmed.includes("|") && nextAlignments) {
      closeList();
      const headers = splitTableRow(trimmed);
      const colCount = Math.max(headers.length, nextAlignments.length);
      const ths = Array.from({ length: colCount }, (_, idx) => {
        const align = nextAlignments[idx];
        const style = align ? ` style="text-align:${align}"` : "";
        return `<th${style}>${formatInlineMarkdown(headers[idx] ?? "")}</th>`;
      }).join("");
      const trs: string[] = [];
      let rowIdx = i + 2;
      while (rowIdx < lines.length) {
        const rowLine = lines[rowIdx].trim();
        if (!rowLine || !rowLine.includes("|") || /^```/.test(rowLine)) break;
        const cells = splitTableRow(rowLine);
        const tds = Array.from({ length: colCount }, (_, idx) => {
          const align = nextAlignments[idx];
          const style = align ? ` style="text-align:${align}"` : "";
          return `<td${style}>${formatInlineMarkdown(cells[idx] ?? "")}</td>`;
        }).join("");
        trs.push(`<tr>${tds}</tr>`);
        rowIdx++;
      }
      out.push(
        `<table><thead><tr>${ths}</tr></thead><tbody>${trs.join("")}</tbody></table>`,
      );
      i = rowIdx - 1;
      continue;
    }
    if (/^---+$/.test(trimmed)) {
      closeList();
      out.push("<hr />");
      continue;
    }
    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      closeList();
      const lvl = heading[1].length;
      const text = formatInlineMarkdown(heading[2]);
      out.push(lvl <= 2 ? `<h2>${text}</h2>` : `<h3>${text}</h3>`);
      continue;
    }
    if (trimmed.startsWith("> ")) {
      closeList();
      out.push(
        `<blockquote>${formatInlineMarkdown(trimmed.slice(2))}</blockquote>`,
      );
      continue;
    }
    if (/^[-*]\s+/.test(trimmed)) {
      if (listType !== "ul") {
        closeList();
        listType = "ul";
        out.push("<ul>");
      }
      out.push(
        `<li>${formatInlineMarkdown(trimmed.replace(/^[-*]\s+/, ""))}</li>`,
      );
      continue;
    }
    if (/^\d+\.\s+/.test(trimmed)) {
      if (listType !== "ol") {
        closeList();
        listType = "ol";
        out.push("<ol>");
      }
      out.push(
        `<li>${formatInlineMarkdown(trimmed.replace(/^\d+\.\s+/, ""))}</li>`,
      );
      continue;
    }
    closeList();
    out.push(`<p>${formatInlineMarkdown(trimmed)}</p>`);
  }
  closeList();
  return out.join("");
}

function inlineNodeToMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent ?? "").replace(/\u00a0/g, " ");
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  if (tag === "br") return "\n";
  if (tag === "img") {
    const src = el.getAttribute("src") ?? "";
    const alt = el.getAttribute("alt") ?? "";
    return src ? `![${alt}](${src})` : "";
  }
  if (tag === "video") {
    const src =
      el.getAttribute("src") ??
      el.querySelector("source")?.getAttribute("src") ??
      "";
    const alt = el.getAttribute("aria-label") ?? el.getAttribute("title") ?? "";
    return src ? `![${alt}](${src})` : "";
  }
  const inner = Array.from(el.childNodes).map(inlineNodeToMarkdown).join("");
  if (tag === "strong" || tag === "b") return inner ? `**${inner}**` : "";
  if (tag === "em" || tag === "i") return inner ? `*${inner}*` : "";
  if (tag === "code") return inner ? `\`${inner}\`` : "";
  if (tag === "a") {
    const href = el.getAttribute("href") ?? "";
    return href ? `[${inner || href}](${href})` : inner;
  }
  return inner;
}

function blockNodeToMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent ?? "").trim();
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  if (tag === "hr") return "---";
  if (tag === "img") {
    const src = el.getAttribute("src") ?? "";
    const alt = el.getAttribute("alt") ?? "";
    return src ? `![${alt}](${src})` : "";
  }
  if (tag === "video") {
    const src =
      el.getAttribute("src") ??
      el.querySelector("source")?.getAttribute("src") ??
      "";
    const alt = el.getAttribute("aria-label") ?? el.getAttribute("title") ?? "";
    return src ? `![${alt}](${src})` : "";
  }
  if (tag === "pre") {
    const code = (el.textContent ?? "").replace(/\n+$/, "");
    return `\`\`\`ts\n${code}\n\`\`\``;
  }
  if (tag === "h1" || tag === "h2") {
    const text = Array.from(el.childNodes)
      .map(inlineNodeToMarkdown)
      .join("")
      .trim();
    return text ? `## ${text}` : "";
  }
  if (tag === "h3" || tag === "h4") {
    const text = Array.from(el.childNodes)
      .map(inlineNodeToMarkdown)
      .join("")
      .trim();
    return text ? `### ${text}` : "";
  }
  if (tag === "blockquote") {
    const text = Array.from(el.childNodes)
      .map(inlineNodeToMarkdown)
      .join("")
      .trim();
    return text
      ? text
          .split("\n")
          .map((l) => `> ${l}`)
          .join("\n")
      : "";
  }
  if (tag === "table") {
    const rows = Array.from(el.querySelectorAll("tr"));
    if (rows.length === 0) return "";
    const serializeCell = (cell: Element) =>
      Array.from(cell.childNodes)
        .map(inlineNodeToMarkdown)
        .join("")
        .replace(/\|/g, "\\|")
        .replace(/\n+/g, " ")
        .trim();
    const headerRow = rows[0];
    const headerCells = Array.from(headerRow.children);
    if (headerCells.length === 0) return "";
    const headers = headerCells.map(serializeCell);
    const separator = headerCells.map((cell) => {
      const align = (cell as HTMLElement).style?.textAlign;
      if (align === "center") return ":---:";
      if (align === "right") return "---:";
      if (align === "left") return ":---";
      return "---";
    });
    const bodyRows = rows.slice(1).map((tr) => {
      const cells = Array.from(tr.children);
      return headerCells.map((_, idx) =>
        cells[idx] ? serializeCell(cells[idx]) : "",
      );
    });
    const lines = [
      `| ${headers.join(" | ")} |`,
      `| ${separator.join(" | ")} |`,
      ...bodyRows.map((cells) => `| ${cells.join(" | ")} |`),
    ];
    return lines.join("\n");
  }
  if (tag === "ul") {
    return Array.from(el.children)
      .map(
        (li) =>
          `- ${Array.from(li.childNodes).map(inlineNodeToMarkdown).join("").trim()}`,
      )
      .filter((line) => line !== "-")
      .join("\n");
  }
  if (tag === "ol") {
    return Array.from(el.children)
      .map(
        (li, idx) =>
          `${idx + 1}. ${Array.from(li.childNodes).map(inlineNodeToMarkdown).join("").trim()}`,
      )
      .filter((line) => !/^\d+\.\s*$/.test(line))
      .join("\n");
  }
  return Array.from(el.childNodes).map(inlineNodeToMarkdown).join("").trim();
}

function serializeEditorToMarkdown(): string {
  if (!editorEl) return activeBody;
  return Array.from(editorEl.childNodes)
    .map(blockNodeToMarkdown)
    .filter(Boolean)
    .join("\n\n");
}

// Sync initial or language-switched markdown into contenteditable element
$effect(() => {
  const key = `${hydratedPostId || "new"}:${activeLang}:${studioMode}`;
  if (editorEl && studioMode === "write" && syncedEditorKey !== key) {
    syncedEditorKey = key;
    editorEl.innerHTML = markdownToEditorHtml(activeBody);
  }
});

// ── Selection Range & Tiptap-Style Commands ──────────────────────────────────

function captureSelectionRange(): void {
  if (typeof window === "undefined" || !editorEl) return;
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) {
    bubbleMenu = { ...bubbleMenu, visible: false };
    return;
  }
  const range = sel.getRangeAt(0);
  if (!editorEl.contains(range.commonAncestorContainer)) {
    bubbleMenu = { ...bubbleMenu, visible: false };
    return;
  }
  savedRange = range.cloneRange();

  if (range.collapsed) {
    bubbleMenu = { ...bubbleMenu, visible: false };
    return;
  }

  const rect = range.getBoundingClientRect();
  if (rect.width > 0 || rect.height > 0) {
    bubbleMenu = {
      visible: true,
      x: rect.left + rect.width / 2,
      y: Math.max(56, rect.top - 10),
    };
  }
}

function restoreSelection(): boolean {
  if (!editorEl) return false;
  editorEl.focus();
  const sel = window.getSelection();
  if (!sel) return false;
  if (savedRange && editorEl.contains(savedRange.commonAncestorContainer)) {
    sel.removeAllRanges();
    sel.addRange(savedRange);
    return true;
  }
  return true;
}

function syncFromEditor(): void {
  setActiveBody(serializeEditorToMarkdown());
}

function execRichCommand(command: string, value?: string): void {
  restoreSelection();
  document.execCommand(command, false, value);
  syncFromEditor();
  captureSelectionRange();
}

function insertHtmlBlock(html: string): void {
  restoreSelection();
  document.execCommand("insertHTML", false, html);
  syncFromEditor();
  captureSelectionRange();
}

function insertTable(): void {
  insertHtmlBlock(
    "<table><thead><tr><th>Column 1</th><th>Column 2</th><th>Column 3</th></tr></thead><tbody><tr><td>Value 1</td><td>Value 2</td><td>Value 3</td></tr><tr><td>Value 4</td><td>Value 5</td><td>Value 6</td></tr></tbody></table><p><br></p>",
  );
}

function toggleInlineCode(): void {
  restoreSelection();
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  const text = range.toString();
  if (text) {
    insertHtmlBlock(`<code>${escapeHtml(text)}</code>&nbsp;`);
  }
}

function insertLink(): void {
  restoreSelection();
  const sel = window.getSelection();
  const selectedText = sel?.toString() || "";
  const url = window.prompt("URL", "https://");
  if (!url || !url.trim()) return;
  const safeUrl = escapeHtml(url.trim());
  const label = escapeHtml(selectedText || url.trim());
  insertHtmlBlock(
    `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${label}</a>&nbsp;`,
  );
}

function handleEditorKeydown(e: KeyboardEvent): void {
  if (e.key === " " && editorEl) {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    const node = range.startContainer;
    if (node.nodeType !== Node.TEXT_NODE) return;
    const textBefore = (node.textContent ?? "").slice(0, range.startOffset);

    const shortcuts: Array<[string, () => void]> = [
      ["##", () => execRichCommand("formatBlock", "<h2>")],
      ["###", () => execRichCommand("formatBlock", "<h3>")],
      [">", () => execRichCommand("formatBlock", "<blockquote>")],
      ["-", () => execRichCommand("insertUnorderedList")],
      ["1.", () => execRichCommand("insertOrderedList")],
      ["---", () => insertHtmlBlock("<hr /><p><br /></p>")],
    ];

    const matched = shortcuts.find(([trigger]) => textBefore === trigger);
    if (matched) {
      e.preventDefault();
      const clearRange = document.createRange();
      clearRange.setStart(node, 0);
      clearRange.setEnd(node, range.startOffset);
      sel.removeAllRanges();
      sel.addRange(clearRange);
      document.execCommand("delete");
      matched[1]();
    }
  }
}

// ── R2 Upload Mutations ──────────────────────────────────────────────────────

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
    const isVideo =
      asset.kind === "video" ||
      asset.mime_type?.startsWith("video/") ||
      isVideoMediaUrl(asset.url);
    const mediaTag = isVideo
      ? `<video src="${escapeHtml(asset.url)}" aria-label="${escapeHtml(alt)}" controls autoplay loop muted playsinline class="my-3 aspect-video w-full rounded-xl object-cover"></video>`
      : `<img src="${escapeHtml(asset.url)}" alt="${escapeHtml(alt)}" />`;
    insertHtmlBlock(`${mediaTag}<p><br /></p>`);
    dashboard.notify(m.editorial_msg_image_inserted(), "success");
  },
  onError: (err: unknown) => {
    dashboard.notify(
      err instanceof Error ? err.message : m.editorial_err_upload(),
      "error",
    );
  },
}));

function handleFileInput(event: Event, mutate: (file: File) => void): void {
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

function scrollToOutlineHeading(text: string): void {
  if (!editorEl) return;
  const headings = Array.from(editorEl.querySelectorAll("h1, h2, h3, h4"));
  const target = headings.find((h) => h.textContent?.trim() === text.trim());
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

const wordCount = $derived.by(() => {
  const text = activeBody.trim();
  return text ? text.split(/\s+/).length : 0;
});
const charCount = $derived(activeBody.length);
const readingMinutes = $derived(Math.max(1, Math.ceil(wordCount / 200)));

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

const selectedCategoryLabel = $derived.by(() => {
  const cat = categories.find((c) => c.id === categoryId);
  return cat ? l(cat.name_ar, cat.name_en) : "";
});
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
  if (studioMode === "write" && editorEl) {
    setActiveBody(serializeEditorToMarkdown());
  }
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
            onclick={() => {
              if (studioMode === "write" && editorEl) setActiveBody(serializeEditorToMarkdown());
              activeLang = "ar";
            }}
          >
            {m.editorial_lang_ar()}
          </Button>
          <Button
            variant={activeLang === "en" ? "secondary" : "ghost"}
            size="xs"
            onclick={() => {
              if (studioMode === "write" && editorEl) setActiveBody(serializeEditorToMarkdown());
              activeLang = "en";
            }}
          >
            {m.editorial_lang_en()}
          </Button>
        </div>

        <div class="mx-1.5 h-4 w-px bg-border"></div>

        {#if studioMode === "write"}
          {#each [
            { label: m.editorial_elem_h2(), icon: Heading2, fn: () => execRichCommand("formatBlock", "<h2>") },
            { label: m.editorial_elem_h3(), icon: Heading3, fn: () => execRichCommand("formatBlock", "<h3>") },
            { label: "B", icon: Bold, fn: () => execRichCommand("bold") },
            { label: "I", icon: Italic, fn: () => execRichCommand("italic") },
            { label: m.editorial_elem_quote(), icon: Quote, fn: () => execRichCommand("formatBlock", "<blockquote>") },
            { label: m.editorial_elem_list(), icon: List, fn: () => execRichCommand("insertUnorderedList") },
            { label: m.editorial_elem_olist(), icon: ListOrdered, fn: () => execRichCommand("insertOrderedList") },
            { label: "Table", icon: Table, fn: insertTable },
            { label: m.editorial_elem_code(), icon: Code, fn: toggleInlineCode },
            { label: m.editorial_elem_link(), icon: Link2, fn: insertLink },
          ] as tool (tool.label)}
            {@const ToolIcon = tool.icon}
            <Tooltip>
              <TooltipTrigger>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onmousedown={(e: MouseEvent) => e.preventDefault()}
                  onclick={tool.fn}
                  aria-label={tool.label}
                >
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
                  accept="image/*,video/mp4,video/webm,video/quicktime"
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
            onclick={() => {
              if (editorEl) setActiveBody(serializeEditorToMarkdown());
              bubbleMenu = { ...bubbleMenu, visible: false };
              studioMode = "preview";
            }}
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

    <!-- Floating Tiptap-Style Selection Bubble Menu -->
    {#if bubbleMenu.visible && studioMode === "write"}
      <div
        class="bubble-menu"
        style="left: {bubbleMenu.x}px; top: {bubbleMenu.y}px;"
        role="toolbar"
        tabindex="-1"
        onmousedown={(e: MouseEvent) => e.preventDefault()}
      >
        <Button variant="ghost" size="icon-xs" onclick={() => execRichCommand("bold")} aria-label="Bold">
          <Bold size={13} />
        </Button>
        <Button variant="ghost" size="icon-xs" onclick={() => execRichCommand("italic")} aria-label="Italic">
          <Italic size={13} />
        </Button>
        <Button variant="ghost" size="icon-xs" onclick={toggleInlineCode} aria-label="Code">
          <Code size={13} />
        </Button>
        <div class="mx-0.5 h-3.5 w-px bg-border"></div>
        <Button variant="ghost" size="icon-xs" onclick={() => execRichCommand("formatBlock", "<h2>")} aria-label="H2">
          <Heading2 size={13} />
        </Button>
        <Button variant="ghost" size="icon-xs" onclick={() => execRichCommand("formatBlock", "<h3>")} aria-label="H3">
          <Heading3 size={13} />
        </Button>
        <Button variant="ghost" size="icon-xs" onclick={() => execRichCommand("formatBlock", "<blockquote>")} aria-label="Quote">
          <Quote size={13} />
        </Button>
        <Button variant="ghost" size="icon-xs" onclick={insertLink} aria-label="Link">
          <Link2 size={13} />
        </Button>
      </div>
    {/if}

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

          <div class="scrollbar-hidden flex-1 space-y-3 overflow-y-auto p-3">
            {#if activeRailPanel === "blocks"}
              <div class="grid grid-cols-2 gap-2">
                {#each [
                  { label: m.editorial_elem_h2(), icon: Heading2, fn: () => execRichCommand("formatBlock", "<h2>") },
                  { label: m.editorial_elem_h3(), icon: Heading3, fn: () => execRichCommand("formatBlock", "<h3>") },
                  { label: m.editorial_elem_quote(), icon: Quote, fn: () => execRichCommand("formatBlock", "<blockquote>") },
                  { label: m.editorial_elem_list(), icon: List, fn: () => execRichCommand("insertUnorderedList") },
                  { label: m.editorial_elem_olist(), icon: ListOrdered, fn: () => execRichCommand("insertOrderedList") },
                  { label: m.editorial_elem_code(), icon: Code, fn: () => insertHtmlBlock('<pre dir="ltr"><code>// code</code></pre><p><br /></p>') },
                  { label: m.editorial_elem_link(), icon: Link2, fn: insertLink },
                  { label: m.editorial_elem_divider(), icon: Minus, fn: () => insertHtmlBlock("<hr /><p><br /></p>") },
                ] as el (el.label)}
                  {@const ElIcon = el.icon}
                  <button
                    type="button"
                    class="element-tile"
                    onmousedown={(e: MouseEvent) => e.preventDefault()}
                    onclick={el.fn}
                  >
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
                    <button
                      type="button"
                      onclick={() => scrollToOutlineHeading(h.text)}
                      class="block w-full truncate rounded px-2 py-1.5 text-start text-muted-foreground hover:bg-muted hover:text-foreground"
                      style="padding-inline-start: {h.level * 10}px"
                    >
                      {h.text}
                    </button>
                  {/each}
                </div>
              {/if}
            {:else if activeRailPanel === "media"}
              <label class="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/40 px-3 py-3 text-xs font-medium hover:bg-muted">
                <Upload size={14} />
                {uploadInlineImageMutation.isPending ? m.editorial_uploading_r2() : m.editorial_upload_r2()}
                <input
                  type="file"
                  accept="image/*,video/mp4,video/webm,video/quicktime"
                  class="hidden"
                  disabled={uploadInlineImageMutation.isPending}
                  onchange={(e) => handleFileInput(e, (f) => uploadInlineImageMutation.mutate(f))}
                />
              </label>
              <div class="space-y-2">
                {#each assets as asset (asset.id)}
                  <div class="rounded-lg border border-border/70 bg-background p-2 text-xs">
                    <div class="truncate font-medium">{l(asset.title_ar, asset.title_en)}</div>
                    <div class="mt-1.5 flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="xs"
                        class="flex-1"
                        onmousedown={(e: MouseEvent) => e.preventDefault()}
                        onclick={() => {
                          const isVideo =
                            asset.kind === "video" ||
                            asset.mime_type?.startsWith("video/") ||
                            isVideoMediaUrl(asset.url);
                          const tag = isVideo
                            ? `<video src="${escapeHtml(asset.url)}" aria-label="${escapeHtml(asset.title_en)}" controls autoplay loop muted playsinline class="my-3 aspect-video w-full rounded-xl object-cover"></video>`
                            : `<img src="${escapeHtml(asset.url)}" alt="${escapeHtml(asset.title_en)}" />`;
                          insertHtmlBlock(`${tag}<p><br /></p>`);
                        }}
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
        <div class="canvas-scroll flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
          <div
            class="mx-auto w-full max-w-[780px] rounded-xl bg-card px-6 py-8 shadow-sm sm:px-12 sm:py-10"
            dir={activeLang === "ar" ? "rtl" : "ltr"}
          >
            <!-- Cover Image Banner -->
            <div class="mb-6">
              {#if ogImageUrl}
                <div class="group relative overflow-hidden rounded-lg">
                  <img src={ogImageUrl} alt={titleEn || titleAr || m.editorial_untitled()} class="max-h-72 w-full object-cover" />
                  <div class="absolute inset-x-0 bottom-0 flex items-center justify-end gap-2 bg-background/80 p-3 opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
                    <label class="cursor-pointer rounded-md bg-foreground px-2.5 py-1 text-xs font-medium text-background transition hover:opacity-90">
                      {m.editorial_replace_cover()}
                      <input
                        type="file"
                        accept="image/*,video/mp4,video/webm,video/quicktime"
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
                <label class="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-muted/50 px-3.5 py-2 text-xs text-muted-foreground transition hover:bg-muted hover:text-foreground">
                  <Upload size={13} />
                  {uploadCoverMutation.isPending ? m.editorial_uploading_r2() : m.editorial_upload_cover_r2()}
                  <input
                    type="file"
                    accept="image/*,video/mp4,video/webm,video/quicktime"
                    class="hidden"
                    disabled={uploadCoverMutation.isPending}
                    onchange={(e) => handleFileInput(e, (f) => uploadCoverMutation.mutate(f))}
                  />
                </label>
              {/if}
            </div>

            {#if studioMode === "write"}
              {#if activeLang === "ar"}
                <textarea
                  rows={2}
                  bind:value={titleAr}
                  oninput={(e) => {
                    isDirty = true;
                    e.currentTarget.style.height = "auto";
                    e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`;
                  }}
                  placeholder={m.editorial_title_placeholder()}
                  class="paper-field w-full resize-none overflow-hidden border-0 bg-transparent text-3xl font-semibold leading-tight tracking-tight placeholder:text-muted-foreground/45 sm:text-4xl"
                ></textarea>
                <textarea
                  rows={2}
                  bind:value={subtitleAr}
                  oninput={(e) => {
                    isDirty = true;
                    e.currentTarget.style.height = "auto";
                    e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`;
                  }}
                  placeholder={m.editorial_subtitle_placeholder()}
                  class="paper-field mt-2 w-full resize-none overflow-hidden border-0 bg-transparent text-lg leading-relaxed text-muted-foreground placeholder:text-muted-foreground/40"
                ></textarea>
                <textarea
                  rows={2}
                  bind:value={excerptAr}
                  oninput={(e) => {
                    isDirty = true;
                    e.currentTarget.style.height = "auto";
                    e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`;
                  }}
                  placeholder={m.editorial_excerpt_placeholder()}
                  class="paper-field mt-2 w-full resize-none overflow-hidden border-0 bg-transparent pb-2 text-sm leading-relaxed text-muted-foreground placeholder:text-muted-foreground/40"
                ></textarea>
              {:else}
                <textarea
                  rows={2}
                  bind:value={titleEn}
                  oninput={(e) => {
                    isDirty = true;
                    e.currentTarget.style.height = "auto";
                    e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`;
                  }}
                  placeholder={m.editorial_title_placeholder()}
                  class="paper-field w-full resize-none overflow-hidden border-0 bg-transparent text-3xl font-semibold leading-tight tracking-tight placeholder:text-muted-foreground/45 sm:text-4xl"
                ></textarea>
                <textarea
                  rows={2}
                  bind:value={subtitleEn}
                  oninput={(e) => {
                    isDirty = true;
                    e.currentTarget.style.height = "auto";
                    e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`;
                  }}
                  placeholder={m.editorial_subtitle_placeholder()}
                  class="paper-field mt-2 w-full resize-none overflow-hidden border-0 bg-transparent text-lg leading-relaxed text-muted-foreground placeholder:text-muted-foreground/40"
                ></textarea>
                <textarea
                  rows={2}
                  bind:value={excerptEn}
                  oninput={(e) => {
                    isDirty = true;
                    e.currentTarget.style.height = "auto";
                    e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`;
                  }}
                  placeholder={m.editorial_excerpt_placeholder()}
                  class="paper-field mt-2 w-full resize-none overflow-hidden border-0 bg-transparent pb-2 text-sm leading-relaxed text-muted-foreground placeholder:text-muted-foreground/40"
                ></textarea>
              {/if}

              <!-- Tiptap-Style WYSIWYG ContentEditable Prose Canvas -->
              <div
                bind:this={editorEl}
                contenteditable="true"
                role="textbox"
                aria-multiline="true"
                tabindex="0"
                data-placeholder={m.editorial_body_placeholder()}
                class="prose-editor mt-4 min-h-[260px] w-full outline-none focus:outline-none"
                oninput={() => {
                  syncFromEditor();
                  captureSelectionRange();
                }}
                onkeyup={captureSelectionRange}
                onmouseup={captureSelectionRange}
                onkeydown={handleEditorKeydown}
                onblur={() => {
                  setTimeout(() => {
                    bubbleMenu = { ...bubbleMenu, visible: false };
                  }, 150);
                }}
              ></div>
            {:else}
              <h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">
                {(activeLang === "ar" ? titleAr || titleEn : titleEn || titleAr) || m.editorial_untitled()}
              </h1>
              {#if activeLang === "ar" ? subtitleAr : subtitleEn}
                <p class="mt-3 text-lg text-muted-foreground">
                  {activeLang === "ar" ? subtitleAr : subtitleEn}
                </p>
              {/if}
              <div class="prose-editor mt-8 border-t border-border/60 pt-6">
                {@html markdownToEditorHtml(activeBody)}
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

          <div class="scrollbar-hidden flex-1 space-y-4 overflow-y-auto p-4 text-xs">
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
                      <SelectItem value={cat.id}>{l(cat.name_ar, cat.name_en)}</SelectItem>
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
                    #{l(tag.name_ar, tag.name_en)}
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
        <span class={isDirty ? "text-foreground" : "text-muted-foreground"}>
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

  .bubble-menu {
    position: fixed;
    z-index: var(--z-index-popover);
    transform: translate(-50%, -100%);
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    border-radius: 8px;
    border: 1px solid var(--color-border);
    background: var(--color-popover);
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.25);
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
    background: var(--color-background);
    overflow: hidden;
  }

  .canvas-scroll {
    scrollbar-width: none;
    -ms-overflow-style: none;
  }

  .canvas-scroll::-webkit-scrollbar {
    display: none;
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

  /* Tiptap-Grade Prose Styling */
  .paper-field:focus,
  .paper-field:focus-visible,
  .prose-editor:focus,
  .prose-editor:focus-visible {
    outline: none !important;
    box-shadow: none !important;
  }

  .prose-editor {
    font-size: 1.05rem;
    line-height: 1.85;
    color: var(--color-foreground);
  }

  .prose-editor:empty::before {
    content: attr(data-placeholder);
    color: var(--color-muted-foreground);
    opacity: 0.5;
    pointer-events: none;
  }

  .prose-editor :global(h2) {
    font-size: 1.6rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    margin: 1.6rem 0 0.65rem;
    line-height: 1.3;
  }

  .prose-editor :global(h3) {
    font-size: 1.25rem;
    font-weight: 600;
    margin: 1.25rem 0 0.5rem;
    line-height: 1.4;
  }

  .prose-editor :global(p) {
    margin: 0.75rem 0;
  }

  .prose-editor :global(blockquote) {
    margin: 1.1rem 0;
    padding-inline-start: 1rem;
    border-inline-start: 3px solid var(--color-primary);
    opacity: 0.85;
    font-style: italic;
  }

  .prose-editor :global(ul),
  .prose-editor :global(ol) {
    margin: 0.75rem 0;
    padding-inline-start: 1.5rem;
  }

  .prose-editor :global(ul) {
    list-style-type: disc;
  }

  .prose-editor :global(ol) {
    list-style-type: decimal;
  }

  .prose-editor :global(code) {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.875em;
    background: var(--color-muted);
    padding: 0.15rem 0.4rem;
    border-radius: 4px;
  }

  .prose-editor :global(pre) {
    margin: 1.1rem 0;
    padding: 1rem;
    border-radius: 8px;
    background: var(--color-muted);
    border: 1px solid var(--color-border);
    color: var(--color-foreground);
    overflow-x: auto;
    font-size: 0.85rem;
    line-height: 1.6;
  }

  .prose-editor :global(pre code) {
    background: transparent;
    padding: 0;
  }

  .prose-editor :global(img) {
    margin: 1.25rem 0;
    width: 100%;
    max-height: 460px;
    object-fit: cover;
    border-radius: 10px;
    border: 1px solid var(--color-border);
  }

  .prose-editor :global(hr) {
    margin: 1.75rem 0;
    border: 0;
    border-top: 1px solid var(--color-border);
  }

  .prose-editor :global(a) {
    color: var(--color-primary);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .prose-editor :global(table) {
    width: 100%;
    margin: 1.5rem 0;
    border-collapse: collapse;
    font-size: 0.9rem;
    border: 1px solid var(--color-border);
    border-radius: 8px;
    overflow: hidden;
  }

  .prose-editor :global(th),
  .prose-editor :global(td) {
    border-bottom: 1px solid var(--color-border);
    padding: 0.65rem 0.9rem;
    text-align: start;
    vertical-align: top;
  }

  .prose-editor :global(thead th) {
    background: var(--color-muted);
    font-weight: 600;
  }

  @media (max-width: 1024px) {
    .properties-inspector {
      display: none;
    }
  }
</style>
