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
    const timer = window.setTimeout(() => (dismissed = true), 200);
    return () => window.clearTimeout(timer);
  });

  onMount(() => {
    const timer = window.setTimeout(() => (minTimeElapsed = true), 1500);
    return () => window.clearTimeout(timer);
  });
</script>

{#if !dismissed}
  <div class:completed={minTimeElapsed && progress >= 100} class="lab-loading">
    <div
      class="lab-loading__counter"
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

<style>
  .lab-loading {
    position: fixed;
    z-index: 9999;
    inset: 0;
    display: flex;
    align-items: center;
    padding-inline: clamp(24px, 4.5vw, 80px);
    background: var(--background);
    color: var(--foreground);
    opacity: 1;
    transition: opacity 500ms ease;
  }

  .lab-loading.completed {
    opacity: 0;
    pointer-events: none;
  }

  .lab-loading__counter {
    display: flex;
    width: 100%;
    align-items: center;
    justify-content: space-between;
    font-size: clamp(96px, 12vw, 216px);
    font-weight: 700;
    letter-spacing: -0.085em;
    line-height: 0.8;
    font-variant-numeric: tabular-nums;
  }

  @media (max-width: 600px) {
    .lab-loading {
      padding-inline: 20px;
    }

    .lab-loading__counter {
      font-size: clamp(72px, 16vw, 112px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .lab-loading {
      transition: none;
    }
  }
</style>
