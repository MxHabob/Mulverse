<script lang="ts" generics="T = never">
import { Tooltip as TooltipPrimitive } from "../../../primitives/index.js";

let { ref = $bindable(null), ...restProps }: TooltipPrimitive.TriggerProps<T> =
  $props();
</script>

<TooltipPrimitive.Trigger bind:ref data-slot="tooltip-trigger" {...restProps} />
