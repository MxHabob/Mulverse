<script lang="ts">
import { projects } from "@mulverse/content/projects";
import { getContext } from "svelte";
import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";
import { m } from "#lib/paraglide/messages.js";
import InfiniteCanvas from "../lib/components/infinite-canvas/infinite-canvas.svelte";
import type { MediaItem } from "../lib/components/infinite-canvas/types";

const labs = getContext<LabsContext>(LABS_CONTEXT);
const media: MediaItem[] = projects.map((project) => {
  return {
    id: project.id,
    url: project.logo ?? project.image,
    width: 512,
    height: 512,
  };
});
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
  if (!labs.archive.hasLoaded && progress >= 100) {
    labs.archive.hasLoaded = true;
  }
}
</script>

<svelte:head>
  <title>{pageTitle}</title>
</svelte:head>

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
