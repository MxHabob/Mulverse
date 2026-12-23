<script lang="ts">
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

<!-- Nordic Dimensional Cobalt Glow -->
<div
  class="pointer-events-none fixed inset-0 z-[1]"
  style="background: radial-gradient(circle at 70% 25%, rgba(56, 87, 255, 0.16), transparent 50%);"
  aria-hidden="true"
></div>

<section class="relative z-10 flex min-h-[100svh] flex-col justify-end px-6 pb-[16svh] pt-28 md:px-[8vw] md:pb-[20svh]">
  <div class="mx-auto w-full max-w-[1440px]">
    <p class="mb-6 flex flex-wrap items-center gap-3 text-xs tracking-[0.16em] text-white/60 uppercase md:mb-8">
      <span>{universe.code}</span>
      <span>·</span>
      <span>{universe.metadata.category}</span>
      <span>·</span>
      <span>{m.lab_world_master_dimension({ dimension: universe.metadata.dimension })}</span>
    </p>

    <h1 class="m-0 max-w-6xl text-[clamp(3.2rem,9.5vw,9.5rem)] leading-[0.98] font-normal tracking-[-0.06em] text-white uppercase rtl:tracking-normal">
      {title}
    </h1>

    <p class="mt-8 max-w-[46ch] text-base leading-relaxed text-white/75 md:mt-10 md:text-xl">
      {description}
    </p>
  </div>
</section>

<section class="relative z-10 mx-auto max-w-7xl px-6 py-24 md:px-12 md:py-32">
  <h2 class="m-0 max-w-5xl text-[clamp(2.2rem,5.5vw,5.5rem)] leading-[1.06] font-normal tracking-[-0.05em] text-white rtl:tracking-normal">
    {identity.creativeConcept}
  </h2>

  <div class="mt-14 grid gap-8 border-t border-white/15 pt-10 md:grid-cols-12">
    <div class="md:col-span-5">
      <p class="mb-4 text-[10px] tracking-[0.14em] text-white/55 uppercase">
        {m.lab_world_master_reality()} · {locale === "ar" ? identity.nameAr : identity.name}
      </p>
      <div class="grid grid-cols-3 gap-3">
        <div class="border border-white/15 p-3">
          <div class="mb-2 h-5 w-full border border-white/15 bg-[#050507]"></div>
          <div class="font-mono text-xs text-white/80">#050507</div>
        </div>
        <div class="border border-white/15 p-3">
          <div class="mb-2 h-5 w-full border border-white/15 bg-[#111216]"></div>
          <div class="font-mono text-xs text-white/80">#111216</div>
        </div>
        <div class="border border-white/15 p-3">
          <div class="mb-2 h-5 w-full border border-white/15 bg-brand-accent"></div>
          <div class="font-mono text-xs text-white/80">var(--brand-accent)</div>
        </div>
      </div>
    </div>

    <div class="md:col-start-7 md:col-span-6">
      <ul class="m-0 flex list-none flex-col gap-3 p-0 text-sm text-white/80 md:text-base">
        {#each identity.designRules as rule (rule)}
          <li class="border-b border-white/15 pb-3">{rule}</li>
        {/each}
      </ul>
    </div>
  </div>

  {#if connectedRealms.length > 0}
    <div class="mt-14 border-t border-white/15 pt-10">
      <p class="mb-4 text-[10px] tracking-[0.14em] text-white/55 uppercase">
        {m.lab_world_master_realms()}
      </p>
      <div class="flex flex-wrap gap-3">
        {#each connectedRealms as realm (realm.id)}
          <a
            href={`/universes/${realm.id}`}
            class="inline-flex items-center gap-2.5 border border-white/20 px-4 py-2 text-xs text-white no-underline transition-colors hover:border-brand-accent hover:bg-brand-accent/15"
          >
            <span
              class="inline-block size-2 rounded-full"
              style={`background: ${realm.orb.palette.secondary};`}
            ></span>
            <span>{locale === "ar" ? realm.nameAr : realm.name}</span>
            <span class="rtl:-scale-x-100" aria-hidden="true">↗</span>
          </a>
        {/each}
      </div>
    </div>
  {/if}
</section>
