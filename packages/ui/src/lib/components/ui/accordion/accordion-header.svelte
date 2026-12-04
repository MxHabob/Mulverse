<script lang="ts">
import { Accordion as AccordionPrimitive } from "../../../primitives/index.js";
import { cn } from "../../../utils.js";

let {
  ref = $bindable(null),
  class: className,
  ...restProps
}: AccordionPrimitive.HeaderProps = $props();
</script>

<AccordionPrimitive.Header
	bind:ref
	data-slot="accordion-header"
	class={cn('flex', className)}
	{...restProps}
/>
