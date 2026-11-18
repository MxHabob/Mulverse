<script lang="ts">
	import type { Snippet } from 'svelte';
	import { ChevronDown } from '../../../icons/index.js';
	import { Accordion as AccordionPrimitive } from '../../../primitives/index.js';
	import { cn } from '../../../utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: AccordionPrimitive.TriggerProps & { children?: Snippet } = $props();
</script>

<AccordionPrimitive.Trigger
	bind:ref
	data-slot="accordion-trigger"
	class={cn(
		'flex flex-1 items-center justify-between gap-4 py-4 text-left text-sm font-medium transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 [&[data-state=open]>svg]:rotate-180',
		className
	)}
	{...restProps}
>
	{@render children?.()}
	<ChevronDown class="size-4 shrink-0 text-muted-foreground transition-transform duration-[var(--duration-normal)] ease-standard" aria-hidden="true" />
</AccordionPrimitive.Trigger>
