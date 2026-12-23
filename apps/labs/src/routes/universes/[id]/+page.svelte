<script lang="ts">
import { prefersReducedMotion } from "@mulverse/ui";
import { resolveUniverseCssVars } from "@mulverse/universes";
import { getContext, onMount } from "svelte";
import Footer from "#lib/components/footer.svelte";
import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";
import { attachSmoothScroll } from "#lib/smooth-scroll";
import {
  UNIVERSE_EXPLORER_REGISTRY,
  type UniverseExplorerEntry,
} from "#lib/universe-explorer/registry/universe-registry";
import WorldCanvas from "#lib/universe-worlds/world-canvas.svelte";
import CartoonWorld from "#lib/universe-worlds/worlds/cartoon-world.svelte";
import CryoWorld from "#lib/universe-worlds/worlds/cryo-world.svelte";
import EmberWorld from "#lib/universe-worlds/worlds/ember-world.svelte";
import MasterWorld from "#lib/universe-worlds/worlds/master-world.svelte";
import MonolithWorld from "#lib/universe-worlds/worlds/monolith-world.svelte";
import type { PageProps } from "./$types";

let { data }: PageProps = $props();
const labs = getContext<LabsContext>(LABS_CONTEXT);

let scroller: HTMLElement | undefined;
let scrollContent: HTMLElement | undefined;
let pointerX = $state(0);
let pointerY = $state(0);
let scrollProgress = $state(0);

const universe = $derived(data.universe);
const identity = $derived(data.identity);
const locale = $derived(labs.locale.current);
const title = $derived(locale === "ar" ? universe.nameAr : universe.name);

const universeCssStyle = $derived.by(() => {
  const vars = resolveUniverseCssVars(identity);
  const entries = Object.entries({
    ...vars,
    "--muted-foreground":
      "color-mix(in oklch, var(--foreground) 65%, transparent)",
  });
  return entries.map(([k, v]) => `${k}: ${v}`).join("; ");
});

const connectedRealms = $derived(
  universe.connections
    .map((id) => UNIVERSE_EXPLORER_REGISTRY.find((entry) => entry.id === id))
    .filter((entry): entry is UniverseExplorerEntry => Boolean(entry)),
);

onMount(() => {
  if (!scroller || !scrollContent) return;
  return attachSmoothScroll(scroller, scrollContent, (scrollTop, limit) => {
    scrollProgress =
      limit > 0 ? Math.min(Math.max(scrollTop / limit, 0), 1) : 0;
  });
});

function handlePointerMove(event: PointerEvent): void {
  if (
    event.pointerType === "touch" ||
    prefersReducedMotion() ||
    !scroller
  ) {
    return;
  }
  const rect = scroller.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  pointerX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
}

function resetPointer(): void {
  pointerX = 0;
  pointerY = 0;
}
</script>

<svelte:head>
  <title>{title} — MULVERSE</title>
</svelte:head>

<main
  bind:this={scroller}
  onpointermove={handlePointerMove}
  onpointerleave={resetPointer}
  style={universeCssStyle}
  class="fixed inset-0 z-[1] overflow-x-hidden overflow-y-auto overscroll-y-none [-webkit-overflow-scrolling:touch] scrollbar-none bg-background font-sans text-foreground"
>
  <WorldCanvas
    identityId={identity.id}
    orb={universe.orb}
    {pointerX}
    {pointerY}
    {scrollProgress}
  />

  <div bind:this={scrollContent} class="relative z-10">
    {#if identity.id === "chroma-toon"}
      <CartoonWorld {universe} {identity} {locale} {connectedRealms} />
    {:else if identity.id === "monolith-mono"}
      <MonolithWorld {universe} {identity} {locale} {connectedRealms} />
    {:else if identity.id === "cryo-void"}
      <CryoWorld {universe} {identity} {locale} {connectedRealms} />
    {:else if identity.id === "solar-ember"}
      <EmberWorld {universe} {identity} {locale} {connectedRealms} />
    {:else}
      <MasterWorld {universe} {identity} {locale} {connectedRealms} />
    {/if}

    <div class="relative z-10">
      <Footer />
    </div>
  </div>
</main>
