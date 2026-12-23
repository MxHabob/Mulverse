<script lang="ts">
import { PixelGlyph } from "@mulverse/ui";
import type { UniverseDefinition } from "@mulverse/universes";
import type { LabsLocale } from "#lib/labs-context";
import { m } from "#lib/paraglide/messages.js";
import type { UniverseExplorerEntry } from "#lib/universe-explorer/registry/universe-registry";

type Props = {
  universe: UniverseExplorerEntry;
  identity: UniverseDefinition;
  locale: LabsLocale;
  connectedRealms: readonly UniverseExplorerEntry[];
};

let { universe, identity, locale, connectedRealms }: Props = $props();

const title = $derived(locale === "ar" ? universe.nameAr : universe.name);
const description = $derived(
  locale === "ar" ? universe.descriptionAr : universe.description,
);
</script>

<!-- Brutalist 1-Bit Swiss Architectural Grid Overlay -->
<div
  class="pointer-events-none fixed inset-0 z-[1] opacity-[0.07]"
  style="background-image: linear-gradient(to right, #000 1px, transparent 1px), linear-gradient(to bottom, #000 1px, transparent 1px); background-size: 64px 64px;"
  aria-hidden="true"
></div>

<section class="relative z-10 flex min-h-[100svh] flex-col justify-end px-6 pb-[14svh] pt-28 md:px-[8vw] md:pb-[18svh]">
  <div class="mx-auto w-full max-w-[1440px] border-t-2 border-black pt-6">
    <div class="mb-8 flex flex-wrap items-center justify-between gap-4 font-mono text-xs tracking-widest uppercase">
      <span class="flex items-center gap-3">
        <span class="inline-block size-3 bg-black"></span>
        <span>{universe.code}</span>
        <span>//</span>
        <span>{identity.code}</span>
      </span>
      <span>[ {universe.metadata.dimension} : 1-BIT MONOLITH ]</span>
    </div>

    <h1 class="m-0 max-w-6xl font-mono text-[clamp(3rem,9vw,8.8rem)] leading-[0.94] font-bold tracking-[-0.06em] uppercase rtl:tracking-normal">
      {title}
    </h1>

    <div class="mt-10 grid gap-6 border-y-2 border-black py-6 md:grid-cols-12">
      <p class="m-0 font-mono text-sm leading-relaxed md:col-span-7 md:text-base">
        {description}
      </p>
      <div class="flex items-center justify-between border-t-2 border-black pt-4 font-mono text-xs uppercase md:col-span-5 md:border-t-0 md:border-s-2 md:ps-6 md:pt-0">
        <span>{m.lab_world_monolith_mode()}: 0PX / 2PX INK</span>
        <span>{m.lab_world_monolith_index()}: {universe.metadata.energyIndex}</span>
      </div>
    </div>
  </div>
</section>

<section class="relative z-10 mx-auto max-w-7xl px-6 py-20 md:px-12 md:py-28">
  <div class="grid border-2 border-black bg-[#F4F4F0]/90 md:grid-cols-12">
    <div class="border-b-2 border-black p-8 md:col-span-7 md:border-e-2 md:border-b-0">
      <p class="mb-4 font-mono text-[11px] tracking-widest uppercase">
        + {m.lab_world_monolith_axiom()}
      </p>
      <h2 class="m-0 font-mono text-[clamp(1.8rem,4vw,3.4rem)] leading-[1.08] font-bold tracking-tight">
        {identity.creativeConcept}
      </h2>
    </div>

    <div class="flex flex-col justify-between p-8 md:col-span-5">
      <p class="mb-4 font-mono text-[11px] tracking-widest uppercase">
        + {m.lab_world_monolith_spec()}
      </p>
      <ul class="m-0 list-none space-y-3 p-0 font-mono text-xs md:text-sm">
        {#each identity.designRules as rule, index (rule)}
          <li class="flex items-start gap-3 border-t border-black pt-3">
            <PixelGlyph value={`0${index + 1}`} class="mt-0.5 h-3 w-auto shrink-0" />
            <span>{rule}</span>
          </li>
        {/each}
      </ul>
    </div>
  </div>

  {#if connectedRealms.length > 0}
    <div class="mt-12 border-2 border-black bg-[#F4F4F0]/90 p-6">
      <p class="mb-4 font-mono text-[11px] tracking-widest uppercase">
        + {m.lab_world_monolith_coords()}
      </p>
      <div class="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
        {#each connectedRealms as realm (realm.id)}
          <a
            href={`/universes/${realm.id}`}
            class="flex items-center justify-between border-2 border-black bg-transparent px-4 py-3 font-mono text-xs font-bold text-black no-underline transition-colors hover:bg-black hover:text-[#F4F4F0]"
          >
            <span>{locale === "ar" ? realm.nameAr : realm.name}</span>
            <span class="rtl:-scale-x-100" aria-hidden="true">↗</span>
          </a>
        {/each}
      </div>
    </div>
  {/if}
</section>
