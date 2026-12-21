<script lang="ts">
import { MULVERSE_MARK } from "@mulverse/identity";
import { getUniverse, type UniverseId } from "@mulverse/universes";
import type { SVGAttributes } from "svelte/elements";
import { cn } from "../../utils.js";

type Props = SVGAttributes<SVGSVGElement> & {
  universe?: UniverseId;
  size?: "sm" | "md" | "lg";
};

let {
  universe = undefined,
  size = "md",
  class: className,
  ...restProps
}: Props = $props();

const sizeClasses = {
  sm: "h-6 w-auto",
  md: "h-9 w-auto",
  lg: "h-14 w-auto",
};

const treatment = $derived(
  universe ? getUniverse(universe).markTreatment : null,
);
</script>

<svg
  viewBox={MULVERSE_MARK.viewBox}
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  role="img"
  aria-label="MULVERSE"
  class={cn("shrink-0 text-foreground", sizeClasses[size], className)}
  {...restProps}
>
  {#if treatment?.shadowOffset}
    <g transform={`translate(${treatment.shadowOffset.x}, ${treatment.shadowOffset.y})`}>
      <path d={MULVERSE_MARK.path} fill={treatment.shadowOffset.color} />
    </g>
  {/if}
  <path
    d={MULVERSE_MARK.path}
    fill={treatment?.fill ?? "currentColor"}
    stroke={treatment?.stroke}
    stroke-width={treatment?.strokeWidth}
    stroke-linejoin={treatment?.stroke ? "round" : undefined}
  />
</svg>
