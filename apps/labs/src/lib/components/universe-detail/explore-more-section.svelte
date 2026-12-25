<script lang="ts">
import { getProject, type ProjectContent } from "@mulverse/content/projects";
import type { UniverseExplorerEntry } from "#lib/universe-explorer/registry/universe-registry";
import ExploreMoreCard from "./explore-more-card.svelte";

type Props = {
  realms: UniverseExplorerEntry[];
  isAr: boolean;
};

let { realms, isAr }: Props = $props();

const items = $derived(
  realms
    .map((realm) => ({
      realm,
      project: getProject(realm.id),
    }))
    .filter(
      (
        item,
      ): item is { realm: UniverseExplorerEntry; project: ProjectContent } =>
        Boolean(item.project),
    ),
);
</script>

{#if items.length > 0}
  <section class="w-full px-[clamp(1.25rem,4.5vw,4.75rem)] pt-16 pb-20">
    <div class="mb-10 flex flex-wrap items-baseline gap-x-4 gap-y-2">
      <h2 class="text-[clamp(2.5rem,11vw,3.5rem)] leading-[1.05] font-normal tracking-tight text-foreground sm:text-5xl">
        {isAr ? "استكشف المزيد" : "Explore more"}
      </h2>
      <span class="font-mono text-sm tracking-[0.12em] uppercase text-foreground/80 sm:text-base">
        {isAr ? "(اكتشف الأكوان الأخرى)" : "(DISCOVER WHAT YOU'VE BEEN MISSING)"}
      </span>
    </div>

    <div class="grid grid-cols-1 gap-5 md:grid-cols-3">
      {#each items as item (item.realm.id)}
        <ExploreMoreCard realm={item.realm} project={item.project} {isAr} />
      {/each}
    </div>
  </section>
{/if}
