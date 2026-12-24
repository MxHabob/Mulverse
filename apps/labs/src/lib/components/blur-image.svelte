<script lang="ts">
import { onMount } from "svelte";

type Props = {
  src: string;
  alt: string;
  class?: string;
  wrapperClass?: string;
  style?: string;
  loading?: "eager" | "lazy";
  fetchpriority?: "high" | "low" | "auto";
};

let {
  src,
  alt,
  class: className = "",
  wrapperClass = "",
  style = "",
  loading = "lazy",
  fetchpriority = "auto",
}: Props = $props();

let imgEl: HTMLImageElement | undefined = $state();
let loaded = $state(false);

async function reveal() {
  if (!imgEl) return;
  try {
    if (typeof imgEl.decode === "function") {
      await imgEl.decode();
    }
  } catch {
    // Fallback to immediate reveal if decode rejects
  }
  loaded = true;
}

onMount(() => {
  if (imgEl?.complete && imgEl.naturalWidth > 0) {
    loaded = true;
  }
});
</script>

<div class={`relative overflow-hidden ${wrapperClass}`} {style}>
  {#if !loaded}
    <div
      class="pointer-events-none absolute inset-0 animate-pulse bg-gradient-to-br from-foreground/[0.06] via-foreground/[0.03] to-foreground/[0.08] backdrop-blur-xl"
      aria-hidden="true"
    ></div>
  {/if}

  <img
    bind:this={imgEl}
    {src}
    {alt}
    {loading}
    {fetchpriority}
    decoding="async"
    onload={reveal}
    onerror={() => (loaded = true)}
    class={`${className} transition-[opacity,filter,transform] duration-500 ease-out ${
      loaded
        ? "opacity-100 blur-0 scale-100"
        : "opacity-0 blur-xl scale-[1.03]"
    }`}
  />
</div>
