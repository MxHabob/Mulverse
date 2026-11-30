<script lang="ts">
import MarkdownIt from "markdown-it";
import { getText } from "@mulverse/catalog";
import type { Markdown } from "@mulverse/catalog";
import type { StoreLocale } from "#lib/i18n.js";

type Props = {
  content: Markdown;
  locale: StoreLocale;
  className?: string;
};

let { content, locale, className = "" }: Props = $props();

const markdown = new MarkdownIt({
  html: false,
  linkify: false,
  typographer: false,
});
const rendered = $derived(markdown.render(getText(content.content, locale)));
</script>

<div class={`markdown-content text-sm leading-6 text-muted-foreground ${className}`}>
  <!-- Raw HTML stays disabled; markdown-it also rejects unsafe link protocols. -->
  {@html rendered}
</div>

<style>
  .markdown-content :global(p) {
    margin-block: 0.75rem;
  }

  .markdown-content :global(p:first-child) {
    margin-block-start: 0;
  }

  .markdown-content :global(h1),
  .markdown-content :global(h2),
  .markdown-content :global(h3),
  .markdown-content :global(h4) {
    margin-block: 1.25rem 0.5rem;
    color: var(--foreground);
    font-weight: var(--font-weight-semibold);
    line-height: var(--leading-heading);
  }

  .markdown-content :global(h1),
  .markdown-content :global(h2) {
    font-size: var(--text-lg);
  }

  .markdown-content :global(h3),
  .markdown-content :global(h4) {
    font-size: var(--text-base);
  }

  .markdown-content :global(ul),
  .markdown-content :global(ol) {
    margin-block: 0.75rem;
    padding-inline-start: 1.5rem;
  }

  .markdown-content :global(ul) {
    list-style: disc;
  }

  .markdown-content :global(ol) {
    list-style: decimal;
  }

  .markdown-content :global(li + li) {
    margin-block-start: 0.25rem;
  }

  .markdown-content :global(a) {
    color: var(--primary);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .markdown-content :global(blockquote) {
    margin-block: 0.75rem;
    border-inline-start: 2px solid var(--border);
    padding-inline-start: 1rem;
  }

  .markdown-content :global(code) {
    border: 1px solid var(--border);
    background: var(--muted);
    padding-inline: 0.25rem;
    font-size: 0.875em;
  }
</style>
