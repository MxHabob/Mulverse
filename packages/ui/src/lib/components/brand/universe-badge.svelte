<script lang="ts">
import { getUniverse, type UniverseId } from "@mulverse/universes";
import { cn } from "../../utils.js";

type Props = {
  universe: UniverseId;
  locale?: "en" | "ar";
  class?: string;
};

let { universe, locale = "en", class: className }: Props = $props();
const def = $derived(getUniverse(universe));
</script>

<span
  class={cn(
    "inline-flex items-center gap-2 border border-border px-2.5 py-1 font-mono text-[11px] tracking-[0.14em] uppercase text-foreground",
    className,
  )}
>
  <span class="text-primary font-semibold">MULVERSE</span>
  <span class="text-muted-foreground">//</span>
  <span>{def.code} · {locale === "ar" ? def.nameAr : def.name}</span>
</span>
