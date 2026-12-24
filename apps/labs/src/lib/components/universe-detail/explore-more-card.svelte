<script lang="ts">
import type { ProjectContent } from "@mulverse/content/projects";
import BlurImage from "#lib/components/blur-image.svelte";
import type { UniverseExplorerEntry } from "#lib/universe-explorer/registry/universe-registry";

type Props = {
  realm: UniverseExplorerEntry;
  project: ProjectContent;
  isAr?: boolean;
};

let { realm, project, isAr = false }: Props = $props();

const mediaTags = $derived(
  project.tags?.length ? project.tags.join(" · ") : project.category,
);
</script>

<a
  href={`/mv/${realm.id}`}
  class="explore-card group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-foreground/[0.04]"
>
  <BlurImage
    src={project.image}
    alt={project.title}
    loading="lazy"
    wrapperClass="explore-card-img absolute inset-0 h-full w-full"
    class="h-full w-full object-cover"
  />

  <div
    class="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-black/50 via-black/10 to-black/80 transition-opacity duration-300 group-hover:opacity-90"
  ></div>

  <div class="absolute inset-0 z-10 flex flex-col justify-between p-5 sm:p-6">
    <!-- Top Row -->
    <div class="flex items-start justify-between gap-3">
      <div class="font-mono text-[11px] leading-snug tracking-[0.14em] uppercase text-white/90">
        <div>{realm.code}</div>
        <div class="text-white/65">{project.platforms[0] ?? "MULVERSE"}</div>
      </div>

      <span
        class="inline-flex size-9 shrink-0 items-center justify-center text-lg text-white/90 transition-transform duration-300 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
        aria-hidden="true"
      >
        {isAr ? "←" : "→"}
      </span>
    </div>

    <!-- Bottom Row -->
    <div class="space-y-1.5">
      <h3 class="text-2xl font-normal tracking-tight text-white sm:text-3xl">
        {project.title}
      </h3>
      <div class="font-mono text-[10px] tracking-[0.16em] uppercase text-white/80">
        {mediaTags}
      </div>
    </div>
  </div>
</a>

<style>
  :global(.explore-card-img) {
    filter: grayscale(100%);
    transform: scale(1);
    transition:
      filter 350ms ease-out 0ms,
      transform 1200ms cubic-bezier(0.22, 1, 0.36, 1) 0ms;
  }

  .explore-card:hover :global(.explore-card-img) {
    filter: grayscale(0%);
    transform: scale(1.06);
    transition:
      filter 350ms ease-out 0ms,
      transform 1200ms cubic-bezier(0.22, 1, 0.36, 1) 500ms;
  }
</style>
