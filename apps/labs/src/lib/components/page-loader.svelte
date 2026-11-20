<script lang="ts">
  import { onMount } from "svelte";
  import { getContext } from "svelte";
  import { m } from "#lib/paraglide/messages.js";
  import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";

  type Props = {
    progress: number;
    total: number;
  };

  let { progress, total }: Props = $props();
  const labs = getContext<LabsContext>(LABS_CONTEXT);
  let minTimeElapsed = $state(false);
  let dismissed = $state(false);
  let visibleProgress = $state(0);
  const loadedCount = $derived(Math.min(total, Math.round((visibleProgress / 100) * total)));
  const loadingLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_loading_archive();
  });
  const loadedLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_loaded_worlds({ loaded: loadedCount, total });
  });

  $effect(() => {
    const target = Math.min(100, Math.max(0, progress));
    const timer = window.setInterval(() => {
      if (visibleProgress >= target) {
        window.clearInterval(timer);
        return;
      }
      visibleProgress = Math.min(target, visibleProgress + Math.max(1, (target - visibleProgress) * 0.1));
    }, 16);
    return () => window.clearInterval(timer);
  });

  $effect(() => {
    if (!minTimeElapsed || progress < 100 || visibleProgress < 99.5) return;
    const timer = window.setTimeout(() => {
      dismissed = true;
      labs.archive.hasLoaded = true;
    }, 200);
    return () => window.clearTimeout(timer);
  });

  onMount(() => {
    const timer = window.setTimeout(() => (minTimeElapsed = true), 1500);
    return () => window.clearTimeout(timer);
  });
</script>

{#if !dismissed}
  <div
    class={`fixed inset-0 z-[9999] flex items-center px-[clamp(24px,4.5vw,80px)] bg-background text-foreground opacity-100 transition-opacity duration-500 [transition-timing-function:ease] motion-reduce:transition-none max-[600px]:px-[20px] ${minTimeElapsed && progress >= 100 ? "pointer-events-none opacity-0" : ""}`}
  >
    <div
      class="flex w-full items-center justify-between text-[clamp(96px,12vw,216px)] leading-[0.8] font-bold tracking-[-0.085em] tabular-nums max-[600px]:text-[clamp(72px,16vw,112px)]"
      role="progressbar"
      aria-label={loadingLabel}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={Math.round(visibleProgress)}
      aria-valuetext={loadedLabel}
    >
      <span aria-hidden="true">{loadedCount}</span>
      <span aria-hidden="true">{total}</span>
    </div>
  </div>
{/if}
