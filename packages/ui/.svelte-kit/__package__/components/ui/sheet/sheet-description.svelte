<script lang="ts">
	import { Dialog as SheetPrimitive } from '../../../primitives/index.js';
	import { cn } from '../../../utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: SheetPrimitive.DescriptionProps = $props();
</script>

<SheetPrimitive.Description
	bind:ref
	data-slot="sheet-description"
	class={cn('text-sm leading-relaxed text-muted-foreground', className)}
	{...restProps}
/>
