<script lang="ts">
import { Accordion as AccordionPrimitive } from "../../../primitives/index.js";
import { cn } from "../../../utils.js";

let {
  ref = $bindable(null),
  class: className,
  ...restProps
}: AccordionPrimitive.ContentProps = $props();
</script>

<AccordionPrimitive.Content
	bind:ref
	data-slot="accordion-content"
	class={cn('overflow-hidden pb-4 text-sm text-muted-foreground', className)}
	{...restProps}
/>
