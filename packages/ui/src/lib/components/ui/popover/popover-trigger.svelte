<script lang="ts">
import { cn } from "../../../utils.js";
import { Popover as PopoverPrimitive } from "../../../primitives/index.js";

let {
  ref = $bindable(null),
  class: className,
  ...restProps
}: PopoverPrimitive.TriggerProps = $props();
</script>

<PopoverPrimitive.Trigger
	bind:ref
	data-slot="popover-trigger"
	class={cn("", className)}
	{...restProps}
/>
