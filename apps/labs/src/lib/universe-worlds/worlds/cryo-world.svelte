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

const chamferClip =
  "clip-path: polygon(18px 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%, 0 18px);";
</script>

<!-- Glacial Laser-Frost Scanline & Vignette -->
<div
  class="pointer-events-none fixed inset-0 z-[1] opacity-30"
  style="background: radial-gradient(circle at 75% 25%, rgba(56, 189, 248, 0.24), transparent 50%), repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(56, 189, 248, 0.04) 4px);"
  aria-hidden="true"
></div>

<section class="relative z-10 flex min-h-[100svh] flex-col justify-end px-6 pb-[14svh] pt-28 md:px-[8vw] md:pb-[18svh]">
  <div class="mx-auto w-full max-w-[1440px]">
    <div class="mb-6 flex flex-wrap items-center gap-3 font-mono text-xs tracking-[0.18em] text-[#38BDF8] uppercase">
      <span class="inline-block size-2 rotate-45 bg-[#38BDF8] shadow-[0_0_12px_#38BDF8]"></span>
      <span>{universe.code}</span>
      <span>//</span>
      <span>{m.lab_world_cryo_telemetry()}</span>
    </div>

    <h1 class="m-0 max-w-6xl text-[clamp(3.2rem,9vw,9rem)] leading-[0.96] font-light tracking-[-0.045em] text-[#EAF7FF] uppercase rtl:tracking-normal">
      {title}
    </h1>

    <div
      class="mt-8 max-w-2xl border border-[#38BDF8]/35 bg-[#0D2133]/55 p-6 backdrop-blur-xl"
      style={chamferClip}
    >
      <p class="m-0 text-base leading-relaxed text-[#EAF7FF]/85 md:text-lg">
        {description}
      </p>
    </div>
  </div>
</section>

<section class="relative z-10 mx-auto max-w-7xl px-6 py-20 md:px-12 md:py-28">
  <div class="grid gap-8 md:grid-cols-12">
    <div
      class="border border-[#38BDF8]/30 bg-[#0D2133]/45 p-8 backdrop-blur-xl md:col-span-7"
      style={chamferClip}
    >
      <p class="mb-4 font-mono text-[11px] tracking-[0.18em] text-[#38BDF8] uppercase">
        {m.lab_world_cryo_concept()}
      </p>
      <h2 class="m-0 text-[clamp(1.8rem,4vw,3.4rem)] leading-[1.08] font-light text-[#EAF7FF]">
        {identity.creativeConcept}
      </h2>
    </div>

    <div
      class="border border-[#38BDF8]/30 bg-[#040B12]/70 p-8 backdrop-blur-xl md:col-span-5"
      style={chamferClip}
    >
      <p class="mb-4 font-mono text-[11px] tracking-[0.18em] text-[#38BDF8] uppercase">
        {m.lab_world_cryo_protocols()}
      </p>
      <ul class="m-0 list-none space-y-3 p-0 text-sm text-[#EAF7FF]/80">
        {#each identity.designRules as rule (rule)}
          <li class="flex items-start gap-3 border-t border-[#38BDF8]/20 pt-3">
            <span class="mt-1.5 inline-block size-1.5 rotate-45 bg-[#38BDF8]"></span>
            <span>{rule}</span>
          </li>
        {/each}
      </ul>
    </div>
  </div>

  {#if connectedRealms.length > 0}
    <div class="mt-12">
      <p class="mb-4 font-mono text-[11px] tracking-[0.18em] text-[#38BDF8] uppercase">
        {m.lab_world_cryo_gates()}
      </p>
      <div class="flex flex-wrap gap-3">
        {#each connectedRealms as realm (realm.id)}
          <a
            href={`/universes/${realm.id}`}
            class="inline-flex items-center gap-3 border border-[#38BDF8]/35 bg-[#0D2133]/50 px-5 py-2.5 text-xs tracking-[0.12em] text-[#EAF7FF] uppercase no-underline backdrop-blur-md transition-colors hover:border-[#38BDF8] hover:bg-[#38BDF8]/15"
            style={chamferClip}
          >
            <span class="inline-block size-1.5 rotate-45 bg-[#38BDF8]"></span>
            <span>{locale === "ar" ? realm.nameAr : realm.name}</span>
            <span class="rtl:-scale-x-100" aria-hidden="true">↗</span>
          </a>
        {/each}
      </div>
    </div>
  {/if}
</section>
