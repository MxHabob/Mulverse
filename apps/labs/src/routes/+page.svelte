<script lang="ts">
  import { universes } from "@mulverse/content/universes";
  import { getContext } from "svelte";
  import { m } from "#lib/paraglide/messages.js";
  import InfiniteCanvas from "../lib/components/infinite-canvas/infinite-canvas.svelte";
  import PageLoader from "#lib/components/page-loader.svelte";
  import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";
  import type { MediaItem } from "../lib/components/infinite-canvas/types";

  const labs = getContext<LabsContext>(LABS_CONTEXT);
  const media: MediaItem[] = universes.map(({ resources, ...universe }) => ({
    id: universe.id,
    url: resources.image,
    width: resources.width,
    height: resources.height,
  }));
  let textureProgress = $state(0);
  const pageTitle = $derived.by(() => {
    labs.locale.current;
    return m.lab_page_title();
  });
  const archiveLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_archive_label();
  });
  const heroTitle = $derived.by(() => {
    labs.locale.current;
    return `${m.lab_hero_title_first()} ${m.lab_hero_title_second()}`;
  });

  function updateTextureProgress(progress: number): void {
    textureProgress = progress;
  }
</script>

<svelte:head>
  <title>{pageTitle}</title>
</svelte:head>

{#if !labs.archive.hasLoaded}
  <PageLoader progress={textureProgress} total={media.length} />
{/if}
<main
  class="fixed inset-0 z-[2] overflow-hidden text-[var(--foreground)] pointer-events-none"
  aria-label={archiveLabel}
>
  <h1 class="sr-only">{heroTitle}</h1>
</main>
<InfiniteCanvas
  {media}
  theme={labs.theme.resolved}
  onTextureProgress={updateTextureProgress}
  showControls
/>
