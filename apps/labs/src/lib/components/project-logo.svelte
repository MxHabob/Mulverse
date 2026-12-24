<script lang="ts">
type Props = {
  src: string;
  alt: string;
  class?: string;
};

let { src, alt, class: className = "h-10 w-auto" }: Props = $props();
let svgMarkup = $state<string | null>(null);

$effect(() => {
  let cancelled = false;
  svgMarkup = null;
  if (!src.endsWith(".svg")) return;

  fetch(src)
    .then((res) => (res.ok ? res.text() : null))
    .then((text) => {
      if (cancelled || !text || !text.includes("<svg")) return;
      svgMarkup = text.replace(
        /<svg\b([^>]*)>/i,
        `<svg$1 class="h-full w-auto max-w-full block">`,
      );
    })
    .catch(() => {});

  return () => {
    cancelled = true;
  };
});
</script>

{#if svgMarkup}
  <span class={`inline-flex items-center justify-center text-foreground ${className}`} role="img" aria-label={alt}>
    {@html svgMarkup}
  </span>
{:else}
  <img {src} {alt} class={`object-contain ${className}`} />
{/if}
