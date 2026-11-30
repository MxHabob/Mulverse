<script lang="ts">
import type { Markdown } from "@mulverse/catalog";
import type { StoreLocale } from "#lib/i18n.js";
import MarkdownContent from "#lib/components/markdown-content.svelte";

type Props = {
  details: Markdown;
  locale: StoreLocale;
};

let { details, locale }: Props = $props();
</script>

<MarkdownContent content={details} {locale} className="mt-3" hideFirstHeading />
