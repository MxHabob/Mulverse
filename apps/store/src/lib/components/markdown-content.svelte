<script lang="ts" module>
import MarkdownIt from "markdown-it";

const markdown = new MarkdownIt({
  html: false,
  linkify: false,
  typographer: false,
});

function stripFirstHeading(value: string): string {
  const trimmedValue = value.trimStart();
  const newlineIndex = trimmedValue.indexOf("\n");
  const firstLine =
    newlineIndex === -1 ? trimmedValue : trimmedValue.slice(0, newlineIndex);
  if (!/^#{1,6}\s+/.test(firstLine)) return value;
  return newlineIndex === -1
    ? ""
    : trimmedValue.slice(newlineIndex + 1).trimStart();
}
</script>

<script lang="ts">
import { getText } from "@mulverse/catalog";
import type { Markdown } from "@mulverse/catalog";
import type { StoreLocale } from "#lib/i18n.js";

type Props = {
  content: Markdown;
  locale: StoreLocale;
  className?: string;
  hideFirstHeading?: boolean;
};

let { content, locale, className = "", hideFirstHeading = false }: Props = $props();

const rendered = $derived.by(() => {
  const value = getText(content.content, locale);
  return markdown.render(hideFirstHeading ? stripFirstHeading(value) : value);
});
</script>

<div class={`markdown-content text-sm leading-6 text-muted-foreground ${className}`}>
  <!-- Raw HTML stays disabled; markdown-it also rejects unsafe link protocols. -->
  {@html rendered}
</div>

<style>
  .markdown-content {
    overflow-wrap: anywhere;
  }

  .markdown-content :global(pre) {
    max-width: 100%;
    overflow-x: auto;
  }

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
