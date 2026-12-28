<script lang="ts">
import type { EditorialBlock } from "#lib/api/platform.js";

type Props = {
  bodyJson: string;
  dir?: "ltr" | "rtl";
};

let { bodyJson, dir = "ltr" }: Props = $props();

const blocks = $derived.by<EditorialBlock[]>(() => {
  if (!bodyJson || !bodyJson.trim()) return [];
  try {
    const parsed = JSON.parse(bodyJson);
    if (Array.isArray(parsed)) return parsed as EditorialBlock[];
  } catch {
    return [{ id: "raw", type: "paragraph", text: bodyJson }];
  }
  return [];
});
</script>

<div class="space-y-6 text-base leading-relaxed" {dir}>
  {#each blocks as block (block.id)}
    {#if block.type === "heading"}
      {#if block.level === 2}
        <h2 class="pt-4 text-2xl font-semibold tracking-tight md:text-3xl">{block.text}</h2>
      {:else}
        <h3 class="pt-2 text-xl font-semibold tracking-tight">{block.text}</h3>
      {/if}
    {:else if block.type === "paragraph"}
      <p class="opacity-85 whitespace-pre-wrap">{block.text}</p>
    {:else if block.type === "quote"}
      <blockquote class="border-s-2 border-current/40 ps-5 py-1 italic opacity-85">
        <p class="text-lg">"{block.text}"</p>
        {#if block.attribution}
          <footer class="mt-2 text-xs font-mono not-italic opacity-65">— {block.attribution}</footer>
        {/if}
      </blockquote>
    {:else if block.type === "callout"}
      <div class="rounded-xl border border-current/15 bg-current/[0.03] p-5">
        {#if block.title}
          <div class="font-mono text-xs uppercase tracking-wider opacity-70 mb-1.5">{block.title}</div>
        {/if}
        <p class="text-sm leading-relaxed opacity-85 whitespace-pre-wrap">{block.text}</p>
      </div>
    {:else if block.type === "code"}
      <div class="overflow-hidden rounded-xl border border-current/15 bg-black/90 text-white" dir="ltr">
        <div class="border-b border-white/10 px-4 py-2 font-mono text-[11px] uppercase text-white/50">
          {block.language || "code"}
        </div>
        <pre class="overflow-x-auto p-4 font-mono text-xs leading-relaxed"><code>{block.code}</code></pre>
      </div>
    {:else if block.type === "image" && block.url}
      <figure class="space-y-2">
        <img
          src={block.url}
          alt={block.alt || ""}
          class="w-full rounded-xl border border-current/15 object-cover"
          loading="lazy"
        />
        {#if block.caption}
          <figcaption class="text-xs opacity-60">{block.caption}</figcaption>
        {/if}
      </figure>
    {:else if block.type === "video" && block.url}
      <div class="space-y-2">
        <div class="overflow-hidden rounded-xl border border-current/15">
          {#if block.url.includes("youtube.com") || block.url.includes("youtu.be") || block.url.includes("vimeo.com")}
            <iframe
              src={block.url}
              title={block.caption || "Embedded video"}
              class="aspect-video w-full"
              allowfullscreen
            ></iframe>
          {:else}
            <video src={block.url} controls class="aspect-video w-full">
              <track kind="captions" />
            </video>
          {/if}
        </div>
        {#if block.caption}
          <p class="text-xs opacity-60">{block.caption}</p>
        {/if}
      </div>
    {:else if block.type === "product_card"}
      <a
        href="/p/{block.productSlug}"
        class="block rounded-xl border border-current/20 p-5 transition hover:border-current/50"
      >
        <div class="font-mono text-xs uppercase tracking-wider opacity-60">
          MULVERSE Product · {block.productSlug}
        </div>
        {#if block.note}
          <p class="mt-1.5 text-sm opacity-85">{block.note}</p>
        {/if}
        <span class="mt-3 inline-block text-xs font-medium underline underline-offset-4">
          Explore {block.productSlug} →
        </span>
      </a>
    {:else if block.type === "divider"}
      <hr class="border-current/15 my-6" />
    {/if}
  {/each}
</div>
