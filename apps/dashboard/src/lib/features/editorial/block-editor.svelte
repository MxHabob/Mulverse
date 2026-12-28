<script lang="ts">
import {
  ArrowDown,
  ArrowUp,
  Code2,
  Copy,
  Eye,
  Heading2,
  Image as ImageIcon,
  MessageSquareQuote,
  Minus,
  Package,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Type,
  Video,
} from "@lucide/svelte";
import { Button } from "@mulverse/ui/components/ui/button";
import { Input } from "@mulverse/ui/components/ui/input";
import { Textarea } from "@mulverse/ui/components/ui/textarea";
import {
  createBlockId,
  createDefaultBlock,
  type EditorialBlock,
} from "./blocks.js";

type Props = {
  blocks: EditorialBlock[];
  dir?: "ltr" | "rtl";
  onchange: (blocks: EditorialBlock[]) => void;
};

let { blocks, dir = "ltr", onchange }: Props = $props();
let previewMode = $state(false);

const blockTypes: {
  type: EditorialBlock["type"];
  label: string;
  icon: typeof Type;
}[] = [
  { type: "paragraph", label: "Paragraph", icon: Type },
  { type: "heading", label: "Heading", icon: Heading2 },
  { type: "quote", label: "Quote", icon: MessageSquareQuote },
  { type: "callout", label: "Callout", icon: Sparkles },
  { type: "code", label: "Code", icon: Code2 },
  { type: "image", label: "Image", icon: ImageIcon },
  { type: "video", label: "Video", icon: Video },
  { type: "product_card", label: "Product", icon: Package },
  { type: "divider", label: "Divider", icon: Minus },
];

function addBlock(type: EditorialBlock["type"], index?: number): void {
  const next = [...blocks];
  const created = createDefaultBlock(type);
  if (typeof index === "number") {
    next.splice(index + 1, 0, created);
  } else {
    next.push(created);
  }
  onchange(next);
}

function updateBlock(index: number, patch: Partial<EditorialBlock>): void {
  const next = blocks.map((b, i) =>
    i === index ? ({ ...b, ...patch } as EditorialBlock) : b,
  );
  onchange(next);
}

function moveBlock(index: number, delta: -1 | 1): void {
  const target = index + delta;
  if (target < 0 || target >= blocks.length) return;
  const next = [...blocks];
  const [item] = next.splice(index, 1);
  if (!item) return;
  next.splice(target, 0, item);
  onchange(next);
}

function duplicateBlock(index: number): void {
  const item = blocks[index];
  if (!item) return;
  const next = [...blocks];
  next.splice(index + 1, 0, { ...item, id: createBlockId() });
  onchange(next);
}

function removeBlock(index: number): void {
  if (blocks.length <= 1) {
    onchange([createDefaultBlock("paragraph")]);
    return;
  }
  onchange(blocks.filter((_, i) => i !== index));
}
</script>

<div class="flex flex-col gap-3 rounded-lg border border-border/70 bg-card/40 p-4" {dir}>
  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
    <div class="flex flex-wrap items-center gap-1.5">
      {#each blockTypes as bt}
        {@const Icon = bt.icon}
        <Button
          type="button"
          variant="outline"
          size="xs"
          onclick={() => addBlock(bt.type)}
          class="gap-1 text-xs"
        >
          <Icon size={12} />
          {bt.label}
        </Button>
      {/each}
    </div>
    <Button
      type="button"
      variant={previewMode ? "default" : "secondary"}
      size="xs"
      onclick={() => (previewMode = !previewMode)}
      class="gap-1.5"
    >
      {#if previewMode}
        <Pencil size={12} />
        Edit
      {:else}
        <Eye size={12} />
        Preview
      {/if}
    </Button>
  </div>

  {#if previewMode}
    <div class="prose prose-sm dark:prose-invert max-w-none space-y-4 py-2">
      {#each blocks as block (block.id)}
        {#if block.type === "heading"}
          {#if block.level === 2}
            <h2 class="text-xl font-semibold tracking-tight">{block.text || "Untitled heading"}</h2>
          {:else}
            <h3 class="text-lg font-medium">{block.text || "Untitled subheading"}</h3>
          {/if}
        {:else if block.type === "paragraph"}
          <p class="leading-relaxed text-foreground/90 whitespace-pre-wrap">{block.text}</p>
        {:else if block.type === "quote"}
          <blockquote class="border-s-2 border-primary ps-4 italic text-muted-foreground">
            <p>{block.text}</p>
            {#if block.attribution}
              <footer class="mt-1 text-xs not-italic font-medium">— {block.attribution}</footer>
            {/if}
          </blockquote>
        {:else if block.type === "callout"}
          <div class="rounded-md border border-border bg-muted/50 p-3.5">
            {#if block.title}
              <div class="text-xs font-semibold uppercase tracking-wider text-primary mb-1">{block.title}</div>
            {/if}
            <div class="text-sm text-foreground/90 whitespace-pre-wrap">{block.text}</div>
          </div>
        {:else if block.type === "code"}
          <pre class="overflow-x-auto rounded-md border border-border bg-muted p-3 text-xs font-mono"><code>{block.code}</code></pre>
        {:else if block.type === "image" && block.url}
          <figure class="space-y-1.5">
            <img src={block.url} alt={block.alt} class="max-h-96 w-full rounded-md object-cover border border-border/50" />
            {#if block.caption}
              <figcaption class="text-xs text-muted-foreground">{block.caption}</figcaption>
            {/if}
          </figure>
        {:else if block.type === "video" && block.url}
          <div class="rounded-md border border-border bg-muted/30 p-3 text-xs">
            Video Embed: <span class="font-mono text-primary">{block.url}</span>
            {#if block.caption}
              <p class="mt-1 text-muted-foreground">{block.caption}</p>
            {/if}
          </div>
        {:else if block.type === "product_card"}
          <div class="rounded-md border border-primary/30 bg-primary/5 p-3 text-sm">
            <span class="font-mono text-xs uppercase text-primary">MULVERSE Product · {block.productSlug}</span>
            {#if block.note}
              <p class="mt-1 text-muted-foreground">{block.note}</p>
            {/if}
          </div>
        {:else if block.type === "divider"}
          <hr class="border-border/60" />
        {/if}
      {/each}
    </div>
  {:else}
    <div class="flex flex-col gap-3">
      {#each blocks as block, idx (block.id)}
        <div class="group relative rounded-md border border-border/60 bg-background/80 p-3 transition-colors hover:border-border">
          <div class="mb-2 flex items-center justify-between gap-2">
            <span class="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              {idx + 1}. {block.type.replace("_", " ")}
            </span>
            <div class="flex items-center gap-1 opacity-75 group-hover:opacity-100">
              <Button type="button" variant="ghost" size="icon-xs" title="Move up" onclick={() => moveBlock(idx, -1)} disabled={idx === 0}>
                <ArrowUp size={12} />
              </Button>
              <Button type="button" variant="ghost" size="icon-xs" title="Move down" onclick={() => moveBlock(idx, 1)} disabled={idx === blocks.length - 1}>
                <ArrowDown size={12} />
              </Button>
              <Button type="button" variant="ghost" size="icon-xs" title="Duplicate" onclick={() => duplicateBlock(idx)}>
                <Copy size={12} />
              </Button>
              <Button type="button" variant="ghost" size="icon-xs" title="Insert paragraph below" onclick={() => addBlock("paragraph", idx)}>
                <Plus size={12} />
              </Button>
              <Button type="button" variant="ghost" size="icon-xs" title="Delete block" onclick={() => removeBlock(idx)}>
                <Trash2 size={12} />
              </Button>
            </div>
          </div>

          {#if block.type === "paragraph"}
            <Textarea
              rows={3}
              value={block.text}
              placeholder={dir === "rtl" ? "اكتب فقرة المقال هنا..." : "Write paragraph content..."}
              oninput={(e) => updateBlock(idx, { text: e.currentTarget.value })}
            />
          {:else if block.type === "heading"}
            <div class="flex items-center gap-2">
              <select
                class="h-9 rounded-md border border-input bg-background px-2 text-xs font-mono"
                value={block.level}
                onchange={(e) => updateBlock(idx, { level: Number(e.currentTarget.value) === 3 ? 3 : 2 })}
              >
                <option value={2}>H2</option>
                <option value={3}>H3</option>
              </select>
              <Input
                value={block.text}
                placeholder={dir === "rtl" ? "عنوان القسم..." : "Section heading..."}
                oninput={(e) => updateBlock(idx, { text: e.currentTarget.value })}
              />
            </div>
          {:else if block.type === "quote"}
            <div class="flex flex-col gap-2">
              <Textarea
                rows={2}
                value={block.text}
                placeholder="Quote text..."
                oninput={(e) => updateBlock(idx, { text: e.currentTarget.value })}
              />
              <Input
                value={block.attribution ?? ""}
                placeholder="Attribution (e.g. Executive Name, Title)"
                oninput={(e) => updateBlock(idx, { attribution: e.currentTarget.value })}
              />
            </div>
          {:else if block.type === "callout"}
            <div class="flex flex-col gap-2">
              <div class="flex items-center gap-2">
                <Input
                  value={block.title ?? ""}
                  placeholder="Callout label (e.g. Key Takeaway)"
                  oninput={(e) => updateBlock(idx, { title: e.currentTarget.value })}
                />
                <select
                  class="h-9 rounded-md border border-input bg-background px-2 text-xs"
                  value={block.tone ?? "info"}
                  onchange={(e) => updateBlock(idx, { tone: e.currentTarget.value as "info" | "accent" | "warning" })}
                >
                  <option value="info">Info</option>
                  <option value="accent">Accent</option>
                  <option value="warning">Warning</option>
                </select>
              </div>
              <Textarea
                rows={2}
                value={block.text}
                placeholder="Callout body..."
                oninput={(e) => updateBlock(idx, { text: e.currentTarget.value })}
              />
            </div>
          {:else if block.type === "code"}
            <div class="flex flex-col gap-2">
              <Input
                value={block.language}
                placeholder="Language (e.g. rust, typescript, bash)"
                oninput={(e) => updateBlock(idx, { language: e.currentTarget.value })}
              />
              <Textarea
                rows={4}
                class="font-mono text-xs"
                dir="ltr"
                value={block.code}
                placeholder="Paste code snippet..."
                oninput={(e) => updateBlock(idx, { code: e.currentTarget.value })}
              />
            </div>
          {:else if block.type === "image"}
            <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Input
                value={block.url}
                dir="ltr"
                placeholder="Image URL (/media/... or https://...)"
                oninput={(e) => updateBlock(idx, { url: e.currentTarget.value })}
              />
              <Input
                value={block.alt}
                placeholder="Alt text for accessibility & SEO"
                oninput={(e) => updateBlock(idx, { alt: e.currentTarget.value })}
              />
              <Input
                class="sm:col-span-2"
                value={block.caption ?? ""}
                placeholder="Optional caption"
                oninput={(e) => updateBlock(idx, { caption: e.currentTarget.value })}
              />
            </div>
          {:else if block.type === "video"}
            <div class="flex flex-col gap-2">
              <Input
                value={block.url}
                dir="ltr"
                placeholder="Video URL (MP4, YouTube, or Vimeo embed URL)"
                oninput={(e) => updateBlock(idx, { url: e.currentTarget.value })}
              />
              <Input
                value={block.caption ?? ""}
                placeholder="Video caption"
                oninput={(e) => updateBlock(idx, { caption: e.currentTarget.value })}
              />
            </div>
          {:else if block.type === "product_card"}
            <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Input
                value={block.productSlug}
                dir="ltr"
                placeholder="Product slug (e.g. orbis, authen, safar)"
                oninput={(e) => updateBlock(idx, { productSlug: e.currentTarget.value })}
              />
              <Input
                value={block.note ?? ""}
                placeholder="Highlight note"
                oninput={(e) => updateBlock(idx, { note: e.currentTarget.value })}
              />
            </div>
          {:else if block.type === "divider"}
            <hr class="my-1 border-border/70" />
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</div>
