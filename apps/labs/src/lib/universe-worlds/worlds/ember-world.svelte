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

<!-- Molten Eclipse Corona Glow -->
<div
  class="pointer-events-none fixed inset-0 z-[1]"
  style="background: radial-gradient(circle at 72% 30%, rgba(255, 77, 45, 0.24), transparent 46%), radial-gradient(circle at 20% 85%, rgba(255, 77, 45, 0.14), transparent 42%);"
  aria-hidden="true"
></div>

<section class="relative z-10 flex min-h-[100svh] flex-col justify-end px-6 pb-[14svh] pt-28 md:px-[8vw] md:pb-[18svh]">
  <div class="mx-auto w-full max-w-[1440px]">
    <div class="mb-6 inline-flex items-center gap-3 rounded-full border border-[#FF4D2D]/40 bg-[#26120E]/75 px-4 py-1.5 text-xs tracking-[0.12em] text-[#FFF3EC] uppercase backdrop-blur-md">
      <span class="inline-block size-2 rounded-full bg-[#FF4D2D] shadow-[0_0_14px_#FF4D2D]"></span>
      <span>{universe.code}</span>
      <span>·</span>
      <span>{universe.metadata.category}</span>
    </div>

    <h1 class="m-0 max-w-6xl text-[clamp(3.2rem,9.5vw,9.2rem)] leading-[0.96] font-semibold tracking-[-0.045em] text-[#FFF3EC] uppercase rtl:tracking-normal">
      {title}
    </h1>

    <p class="mt-8 max-w-[46ch] text-base leading-relaxed text-[#FFF3EC]/80 md:text-xl">
      {description}
    </p>
  </div>
</section>

<section class="relative z-10 mx-auto max-w-7xl px-6 py-20 md:px-12 md:py-28">
  <div class="grid gap-8 md:grid-cols-12">
    <div class="rounded-[1.5rem] border border-[#FF4D2D]/30 bg-[#26120E]/55 p-8 backdrop-blur-xl md:col-span-7">
      <p class="mb-4 text-xs tracking-[0.14em] text-[#FF4D2D] uppercase">
        {m.lab_world_ember_horizon()}
      </p>
      <h2 class="m-0 text-[clamp(1.8rem,4vw,3.4rem)] leading-[1.08] font-medium text-[#FFF3EC]">
        {identity.creativeConcept}
      </h2>
    </div>

    <div class="flex flex-col justify-between rounded-[1.5rem] border border-[#FF4D2D]/25 bg-[#0D0605]/70 p-8 backdrop-blur-xl md:col-span-5">
      <p class="mb-4 text-xs tracking-[0.14em] text-[#FF4D2D] uppercase">
        {m.lab_world_ember_laws()}
      </p>
      <ul class="m-0 list-none space-y-3 p-0 text-sm text-[#FFF3EC]/80">
        {#each identity.designRules as rule (rule)}
          <li class="rounded-xl border border-[#FF4D2D]/20 bg-[#26120E]/45 px-4 py-3">
            {rule}
          </li>
        {/each}
      </ul>
    </div>
  </div>

  {#if connectedRealms.length > 0}
    <div class="mt-12">
      <p class="mb-4 text-xs tracking-[0.14em] text-[#FF4D2D] uppercase">
        {m.lab_world_ember_realms()}
      </p>
      <div class="flex flex-wrap gap-3">
        {#each connectedRealms as realm (realm.id)}
          <a
            href={`/universes/${realm.id}`}
            class="inline-flex items-center gap-3 rounded-full border border-[#FF4D2D]/35 bg-[#26120E]/65 px-5 py-2.5 text-xs tracking-[0.08em] text-[#FFF3EC] uppercase no-underline backdrop-blur-md transition-all hover:border-[#FF4D2D] hover:bg-[#FF4D2D]/20"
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
