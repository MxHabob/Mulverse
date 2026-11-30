<script lang="ts">
import { getLogo } from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import type { StoreLocale } from "#lib/i18n.js";

type Props = {
  app: App;
  locale: StoreLocale;
  size?: number;
  className?: string;
  decorative?: boolean;
};

let {
  app,
  locale,
  size = 40,
  className = "",
  decorative = false,
}: Props = $props();

const logo = $derived.by(() => {
  const value = getLogo(app.slug, locale);
  if (!value) throw new Error(`Missing logo for app "${app.slug}".`);
  return value;
});
</script>

<img
  src={logo.dataUri}
  alt={decorative ? "" : logo.alt}
  class={className}
  width={size}
  height={size}
  loading="lazy"
  decoding="async"
/>
