<script lang="ts">
import type { SVGAttributes } from "svelte/elements";
import { cn } from "../../../utils.js";
import { buildPixelGlyphLayout } from "./glyphs.js";

let {
  value,
  letterSpacing = 1,
  class: className,
  ...restProps
}: SVGAttributes<SVGSVGElement> & {
  value: string;
  letterSpacing?: number;
} = $props();

const layout = $derived(buildPixelGlyphLayout(value, letterSpacing));
</script>

<svg
  viewBox={`0 0 ${layout.width} ${layout.height}`}
  fill="currentColor"
  xmlns="http://www.w3.org/2000/svg"
  role="img"
  aria-label={value}
  shape-rendering="crispEdges"
  class={cn("inline-block shrink-0", className)}
  {...restProps}
>
  {#each layout.rects as rect, index (`${rect.x}-${rect.y}-${index}`)}
    <rect x={rect.x} y={rect.y} width={rect.width} height={rect.height} />
  {/each}
</svg>
