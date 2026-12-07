<script lang="ts">
type Props = {
  progress: number;
  visible: boolean;
};

let { progress, visible }: Props = $props();
const top = $derived(`${Math.min(14, Math.max(0, progress * 14))}svh`);
</script>

<div id="scrollbar" class:visible aria-hidden="true">
  <span class="scrollbar-thumb" style:top></span>
</div>

<style>
  #scrollbar {
    position: fixed;
    z-index: var(--z-index-scrollbar);
    top: 40svh;
    inset-inline-end: 6px;
    width: 6px;
    height: 20svh;
    border-radius: 4px;
    background: color-mix(in srgb, var(--canvas) 10%, transparent);
    mix-blend-mode: difference;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.5s ease;
  }

  #scrollbar.visible {
    opacity: 1;
  }

  .scrollbar-thumb {
    position: absolute;
    top: 0;
    inset-inline-start: 0;
    width: 6px;
    height: 6.5svh;
    border-radius: 4px;
    background: var(--canvas);
    transition: top 0.3s ease;
  }

  @media (max-width: 811px) {
    #scrollbar {
      inset-inline-end: 3px;
      width: 5px;
    }

    .scrollbar-thumb {
      width: 5px;
    }
  }
</style>
