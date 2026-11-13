<script lang="ts">
	import { Dialog as SheetPrimitive } from '../../../primitives/index.js';
	import { cn } from '../../../utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: SheetPrimitive.TitleProps = $props();
</script>

<SheetPrimitive.Title
	bind:ref
	data-slot="sheet-title"
	class={cn('text-base font-semibold leading-none tracking-tight text-foreground', className)}
	{...restProps}
/>
