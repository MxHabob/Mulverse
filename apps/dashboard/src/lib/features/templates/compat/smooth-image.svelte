<script lang="ts">
let {
  src = "",
  alt = "",
  class: className = "",
  containerClass = "",
}: {
  src?: string;
  alt?: string;
  class?: string;
  containerClass?: string;
} = $props();
</script>

{#if src}
  <div class={containerClass}>
    <img {src} {alt} class={className} loading="lazy" />
  </div>
{/if}
