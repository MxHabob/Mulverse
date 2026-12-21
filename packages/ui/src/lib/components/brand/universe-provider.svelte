<script lang="ts">
import {
  applyUniverse,
  getUniverse,
  type UniverseId,
} from "@mulverse/universes";
import type { Snippet } from "svelte";
import { onMount } from "svelte";

type Props = {
  universe: UniverseId;
  global?: boolean;
  class?: string;
  children: Snippet;
};

let {
  universe,
  global = false,
  class: className = "",
  children,
}: Props = $props();

const def = $derived(getUniverse(universe));

onMount(() => {
  if (global) {
    applyUniverse(universe);
  }
});

$effect(() => {
  if (global && typeof document !== "undefined") {
    applyUniverse(universe);
  }
});
</script>

{#if global}
  {@render children()}
{:else}
  <div
    data-universe={def.id}
    class:dark={def.defaultMode === "dark"}
    class={className}
  >
    {@render children()}
  </div>
{/if}
