<script lang="ts">
import type { Markdown } from "@mulverse/catalog";
import type { StoreLocale } from "#lib/i18n.js";
import MarkdownContent from "#lib/components/markdown-content.svelte";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  details: Markdown;
  locale: StoreLocale;
};

let { details, locale }: Props = $props();
</script>

<section class="!p-0" aria-labelledby="store-app-details-heading">
  <h2 id="store-app-details-heading" class="text-sm font-semibold">
    {m.store_app_details({}, { locale })}
  </h2>
  <MarkdownContent content={details} {locale} className="mt-2" />
</section>
