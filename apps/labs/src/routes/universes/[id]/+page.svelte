<script lang="ts">
import { PixelGlyph } from "@mulverse/ui";
import { Logo } from "@mulverse/ui/components/ui/logo";
import { getContext } from "svelte";
import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";
import { UNIVERSE_EXPLORER_REGISTRY } from "#lib/universe-explorer/registry/universe-registry";
import type { PageProps } from "./$types";

let { data }: PageProps = $props();
const labs = getContext<LabsContext>(LABS_CONTEXT);

const universe = $derived(data.universe);
const isAr = $derived(labs.locale.current === "ar");
const title = $derived(isAr ? universe.nameAr : universe.name);
const description = $derived(
  isAr ? universe.descriptionAr : universe.description,
);

const connectedRealms = $derived(
  universe.connections
    .map((id) => UNIVERSE_EXPLORER_REGISTRY.find((entry) => entry.id === id))
    .filter((entry) => Boolean(entry)),
);
</script>

<svelte:head>
  <title>{title} — MULVERSE</title>
</svelte:head>

<main
  class="relative min-h-svh overflow-x-hidden bg-background px-[clamp(20px,5vw,72px)] pt-[clamp(96px,14vh,148px)] pb-16 text-foreground"
>
  <div
    class="pointer-events-none fixed inset-0 opacity-25 transition-opacity duration-700"
    style={`background: radial-gradient(circle at 70% 22%, color-mix(in oklch, ${universe.orb.palette.secondary} 28%, transparent), transparent 55%), radial-gradient(circle at 20% 80%, color-mix(in oklch, ${universe.orb.palette.primary} 32%, transparent), transparent 52%);`}
  ></div>

  <div class="relative z-10 mx-auto max-w-5xl">
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-foreground/10 pb-6">
      <div class="flex items-center gap-3 text-[11px] tracking-[0.18em] uppercase text-muted-foreground">
        <span
          class="inline-block size-2.5 rounded-full"
          style={`background: ${universe.orb.palette.secondary}; box-shadow: 0 0 14px ${universe.orb.palette.glow};`}
        ></span>
        <Logo class="h-4 w-auto text-foreground" aria-hidden="true" />
        <span class="font-semibold text-foreground">MULVERSE</span>
        <span>//</span>
        <PixelGlyph value={universe.code} class="h-3.5 w-auto text-foreground/85" />
        <span class="border border-foreground/15 px-2 py-0.5 text-[9px]">
          {universe.status}
        </span>
      </div>

      <a
        href="/"
        class="inline-flex items-center gap-2 border border-foreground/18 bg-foreground/5 px-3.5 py-1.5 text-[11px] tracking-[0.1em] uppercase text-foreground no-underline transition-colors hover:border-foreground/45 hover:bg-foreground/10"
      >
        {isAr ? "العودة إلى فضاء الأكوان" : "Multiverse Space"}
      </a>
    </div>

    <div class="mt-10 grid items-center gap-10 md:grid-cols-[1.15fr_0.85fr]">
      <div>
        <div class="text-xs tracking-[0.16em] uppercase text-muted-foreground">
          {universe.metadata.category} · {universe.metadata.dimension}
        </div>
        <h1 class="mt-3 text-[clamp(2.25rem,5vw,4rem)] font-semibold leading-[1.04] tracking-tight">
          {title}
        </h1>
        <p class="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
          {description}
        </p>

        <div class="mt-8 grid grid-cols-3 gap-4 border-y border-foreground/10 py-5 text-xs">
          <div>
            <div class="text-[10px] tracking-[0.12em] uppercase text-muted-foreground/75">
              {isAr ? "الهوية" : "Identity"}
            </div>
            <div class="mt-1 font-medium">{universe.identityRef}</div>
          </div>
          <div>
            <div class="text-[10px] tracking-[0.12em] uppercase text-muted-foreground/75">
              {isAr ? "الطراز" : "Archetype"}
            </div>
            <div class="mt-1 font-medium">{universe.orb.archetype}</div>
          </div>
          <div>
            <div class="text-[10px] tracking-[0.12em] uppercase text-muted-foreground/75">
              {isAr ? "مؤشر الطاقة" : "Energy"}
            </div>
            <div class="mt-1 font-medium">{universe.metadata.energyIndex}</div>
          </div>
        </div>

        {#if connectedRealms.length > 0}
          <div class="mt-8">
            <div class="text-[10px] tracking-[0.16em] uppercase text-muted-foreground">
              {isAr ? "الانتقال المباشر إلى الأكوان المتصلة" : "Traverse Connected Realms"}
            </div>
            <div class="mt-3 flex flex-wrap gap-2">
              {#each connectedRealms as realm (realm?.id)}
                {#if realm}
                  <a
                    href={`/universes/${realm.id}`}
                    class="inline-flex items-center gap-2 border border-foreground/16 bg-foreground/[0.04] px-3.5 py-2 text-xs text-foreground no-underline transition-colors hover:border-foreground/45 hover:bg-foreground/10"
                  >
                    <span
                      class="inline-block size-1.5 rounded-full"
                      style={`background: ${realm.orb.palette.secondary};`}
                    ></span>
                    <span>{isAr ? realm.nameAr : realm.name}</span>
                  </a>
                {/if}
              {/each}
            </div>
          </div>
        {/if}
      </div>

      <div class="relative flex items-center justify-center">
        <div
          class="relative aspect-square w-full max-w-[360px] overflow-hidden border border-foreground/12 bg-background/60 p-6 backdrop-blur-xl"
          style={`box-shadow: 0 32px 90px -28px color-mix(in oklch, ${universe.orb.palette.secondary} 36%, transparent);`}
        >
          {#if data.imageUrl}
            <img
              src={data.imageUrl}
              alt={title}
              class="h-full w-full object-contain"
            />
          {/if}
        </div>
      </div>
    </div>
  </div>
</main>
