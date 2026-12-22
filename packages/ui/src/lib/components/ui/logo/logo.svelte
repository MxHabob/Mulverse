<script lang="ts">
import { MULVERSE_MARK } from "@mulverse/identity";
import type { SVGAttributes } from "svelte/elements";
import { cn } from "../../../utils.js";

export type LogoSize = "sm" | "md" | "lg";

let {
  size = "md",
  class: className,
  ...restProps
}: SVGAttributes<SVGSVGElement> & {
  size?: LogoSize;
} = $props();

const sizeClasses: Record<LogoSize, string> = {
  sm: "h-5 w-auto",
  md: "h-7 w-auto",
  lg: "h-10 w-auto",
};
</script>

<svg
  viewBox={MULVERSE_MARK.viewBox}
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  role="img"
  aria-label="Mulverse"
  class={cn('shrink-0 text-foreground', sizeClasses[size], className)}
  {...restProps}
>
  <path
    d={MULVERSE_MARK.path}
    fill="currentColor"
  />
</svg>
