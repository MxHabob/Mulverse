<script lang="ts">
import BlurMedia from "#lib/components/portfolio/blur-media.svelte";
import { isVideoMediaUrl, type EditorialBlock } from "#lib/api/platform.js";

type Props = {
  bodyJson: string;
  dir?: "ltr" | "rtl";
};

let { bodyJson, dir = "ltr" }: Props = $props();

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
    (_, alt: string, url: string) =>
      isVideoMediaUrl(url)
        ? `<video src="${url}" aria-label="${alt}" controls autoplay loop muted playsinline class="my-4 aspect-video w-full rounded-xl object-cover"></video>`
        : `<img src="${url}" alt="${alt}" class="my-4 w-full rounded-xl object-cover" loading="lazy" decoding="async" />`,
  );
  out = out.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g,
    '<a href="$2" class="underline underline-offset-4 hover:opacity-75" rel="noopener noreferrer">$1</a>',
  );
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  out = out.replace(
    /`([^`]+)`/g,
    '<code class="rounded bg-current/[0.08] px-1.5 py-0.5 font-mono text-[0.875em]">$1</code>',
  );
  return out;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim();
  const stripped = trimmed.replace(/^\|/, "").replace(/\|$/, "");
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

type TableAlignment = "left" | "center" | "right" | null;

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

function getAlignmentClass(align: TableAlignment | undefined): string {
  if (align === "center") return "text-center";
  if (align === "right") return "text-right";
  if (align === "left") return "text-left";
  return "text-start";
}

function parseMarkdownToHtml(md: string): string {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let inCode = false;
  let codeLang = "";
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
        codeLang = line.trimStart().slice(3).trim();
        codeLines = [];
      } else {
        out.push(
          `<div class="my-5 overflow-hidden rounded-xl bg-black/90 text-white" dir="ltr">${
            codeLang
              ? `<div class="border-b border-white/10 px-4 py-2 font-mono text-[11px] uppercase text-white/50">${escapeHtml(codeLang)}</div>`
              : ""
          }<pre class="overflow-x-auto p-4 font-mono text-xs leading-relaxed"><code>${escapeHtml(codeLines.join("\n"))}</code></pre></div>`,
        );
        inCode = false;
        codeLang = "";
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
      const theadCells = Array.from({ length: colCount }, (_, idx) => {
        const alignClass = getAlignmentClass(nextAlignments[idx]);
        const cellHtml = formatInlineMarkdown(headers[idx] ?? "");
        return `<th class="border-b border-current/15 px-4 py-3 font-medium ${alignClass}">${cellHtml}</th>`;
      }).join("");

      const bodyRows: string[] = [];
      let rowIdx = i + 2;
      while (rowIdx < lines.length) {
        const rowLine = lines[rowIdx].trim();
        if (!rowLine || !rowLine.includes("|") || /^```/.test(rowLine)) break;
        const cells = splitTableRow(rowLine);
        const tds = Array.from({ length: colCount }, (_, idx) => {
          const alignClass = getAlignmentClass(nextAlignments[idx]);
          const cellHtml = formatInlineMarkdown(cells[idx] ?? "");
          return `<td class="border-b border-current/10 px-4 py-3 align-top tabular-nums ${alignClass}">${cellHtml}</td>`;
        }).join("");
        bodyRows.push(`<tr class="last:[&>td]:border-b-0">${tds}</tr>`);
        rowIdx++;
      }

      out.push(
        `<div class="my-6 overflow-x-auto rounded-xl border border-current/15"><table class="w-full border-collapse text-sm"><thead class="bg-current/[0.04]"><tr>${theadCells}</tr></thead><tbody class="opacity-90">${bodyRows.join("")}</tbody></table></div>`,
      );
      i = rowIdx - 1;
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      closeList();
      out.push('<hr class="my-6 border-current/15" />');
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      closeList();
      const level = headingMatch[1].length;
      const text = formatInlineMarkdown(headingMatch[2]);
      if (level <= 2) {
        out.push(
          `<h2 class="pt-4 text-2xl font-medium tracking-tight md:text-3xl">${text}</h2>`,
        );
      } else {
        out.push(
          `<h3 class="pt-2 text-xl font-medium tracking-tight">${text}</h3>`,
        );
      }
      continue;
    }

    if (trimmed.startsWith("> ")) {
      closeList();
      out.push(
        `<blockquote class="border-s-2 border-current/30 ps-5 py-1 italic opacity-85"><p class="text-lg">${formatInlineMarkdown(trimmed.slice(2))}</p></blockquote>`,
      );
      continue;
    }

    const ulMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (ulMatch) {
      if (listType !== "ul") {
        closeList();
        listType = "ul";
        out.push('<ul class="list-disc space-y-1.5 ps-6 opacity-85">');
      }
      out.push(`<li>${formatInlineMarkdown(ulMatch[1])}</li>`);
      continue;
    }

    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (listType !== "ol") {
        closeList();
        listType = "ol";
        out.push('<ol class="list-decimal space-y-1.5 ps-6 opacity-85">');
      }
      out.push(`<li>${formatInlineMarkdown(olMatch[1])}</li>`);
      continue;
    }

    closeList();
    out.push(
      `<p class="opacity-85 leading-relaxed">${formatInlineMarkdown(trimmed)}</p>`,
    );
  }

  closeList();
  return out.join("\n");
}

const parsedBlocks = $derived.by<EditorialBlock[] | null>(() => {
  const raw = bodyJson?.trim() ?? "";
  if (!raw) return [];
  if (raw.startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as EditorialBlock[];
    } catch {
      // Fall through to Markdown
    }
  }
  return null;
});

const markdownHtml = $derived(
  parsedBlocks === null ? parseMarkdownToHtml(bodyJson) : "",
);
</script>

<div class="space-y-5 text-base leading-relaxed" {dir}>
  {#if parsedBlocks === null}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    {@html markdownHtml}
  {:else}
    {#each parsedBlocks as block (block.id)}
      {#if block.type === "heading"}
        {#if block.level === 2}
          <h2 class="pt-4 text-2xl font-medium tracking-tight md:text-3xl">{block.text}</h2>
        {:else}
          <h3 class="pt-2 text-xl font-medium tracking-tight">{block.text}</h3>
        {/if}
      {:else if block.type === "paragraph"}
        <p class="opacity-85 whitespace-pre-wrap">{block.text}</p>
      {:else if block.type === "quote"}
        <blockquote class="border-s-2 border-current/35 ps-5 py-1 italic opacity-85">
          <p class="text-lg">"{block.text}"</p>
          {#if block.attribution}
            <footer class="mt-2 text-xs font-mono not-italic opacity-65">— {block.attribution}</footer>
          {/if}
        </blockquote>
      {:else if block.type === "callout"}
        <div class="rounded-xl bg-current/[0.03] p-5">
          {#if block.title}
            <div class="mb-1.5 font-mono text-xs uppercase tracking-wider opacity-70">{block.title}</div>
          {/if}
          <p class="text-sm leading-relaxed opacity-85 whitespace-pre-wrap">{block.text}</p>
        </div>
      {:else if block.type === "code"}
        <div class="overflow-hidden rounded-xl bg-black/90 text-white" dir="ltr">
          <div class="border-b border-white/10 px-4 py-2 font-mono text-[11px] uppercase text-white/50">
            {block.language || "code"}
          </div>
          <pre class="overflow-x-auto p-4 font-mono text-xs leading-relaxed"><code>{block.code}</code></pre>
        </div>
      {:else if block.type === "image" && block.url}
        <figure class="space-y-2">
          <div class="overflow-hidden rounded-xl bg-current/[0.04]">
            <BlurMedia
              type={isVideoMediaUrl(block.url) ? "video" : "image"}
              src={block.url}
              alt={block.alt || ""}
              loading="lazy"
            />
          </div>
          {#if block.caption}
            <figcaption class="text-xs opacity-60">{block.caption}</figcaption>
          {/if}
        </figure>
      {:else if block.type === "video" && block.url}
        <div class="space-y-2">
          <div class="aspect-video overflow-hidden rounded-xl bg-current/[0.04]">
            {#if block.url.includes("youtube.com") || block.url.includes("youtu.be") || block.url.includes("vimeo.com")}
              <iframe
                src={block.url}
                title={block.caption || "Embedded video"}
                class="h-full w-full"
                allowfullscreen
              ></iframe>
            {:else}
              <BlurMedia
                type="video"
                src={block.url}
                alt={block.caption || "Embedded video"}
                loading="lazy"
              />
            {/if}
          </div>
          {#if block.caption}
            <p class="text-xs opacity-60">{block.caption}</p>
          {/if}
        </div>
      {:else if block.type === "product_card"}
        <a
          href="/p/{block.productSlug}"
          class="block rounded-xl bg-current/[0.03] p-5 transition hover:bg-current/[0.06]"
        >
          <div class="font-mono text-xs uppercase tracking-wider opacity-60">
            {block.productSlug}
          </div>
          {#if block.note}
            <p class="mt-1.5 text-sm opacity-85">{block.note}</p>
          {/if}
        </a>
      {:else if block.type === "experiment_embed"}
        <a
          href="https://labs.mulverse.com/mv/{block.slug}"
          target="_blank"
          rel="noopener noreferrer"
          class="flex items-center justify-between gap-4 rounded-xl bg-current/[0.04] p-5 transition hover:bg-current/[0.07]"
        >
          <div>
            <div class="font-mono text-[11px] uppercase tracking-wider opacity-55">
              Mulverse Labs · {block.slug}
            </div>
            {#if block.title}
              <div class="mt-1 text-base font-medium">{block.title}</div>
            {/if}
            {#if block.note}
              <p class="mt-1 text-sm opacity-75">{block.note}</p>
            {/if}
          </div>
          <span class="font-mono text-sm opacity-70" aria-hidden="true">↗</span>
        </a>
      {:else if block.type === "table"}
        <figure class="my-6 space-y-2">
          <div class="overflow-x-auto rounded-xl border border-current/15">
            <table class="w-full border-collapse text-sm">
              <thead class="bg-current/[0.04]">
                <tr>
                  {#each block.headers as header, colIdx (colIdx)}
                    <th class="border-b border-current/15 px-4 py-3 font-medium {getAlignmentClass(block.alignments?.[colIdx] ?? null)}">
                      {@html formatInlineMarkdown(header)}
                    </th>
                  {/each}
                </tr>
              </thead>
              <tbody class="opacity-90">
                {#each block.rows as row, rowIdx (rowIdx)}
                  <tr class="last:[&>td]:border-b-0">
                    {#each block.headers as _, colIdx (colIdx)}
                      <td class="border-b border-current/10 px-4 py-3 align-top tabular-nums {getAlignmentClass(block.alignments?.[colIdx] ?? null)}">
                        {@html formatInlineMarkdown(row[colIdx] ?? "")}
                      </td>
                    {/each}
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
          {#if block.caption}
            <figcaption class="text-xs opacity-60">{block.caption}</figcaption>
          {/if}
        </figure>
      {:else if block.type === "divider"}
        <hr class="my-6 border-current/15" />
      {/if}
    {/each}
  {/if}
</div>
