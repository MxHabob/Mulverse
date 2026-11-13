<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Accordion as AccordionPrimitive } from '../../../primitives/index.js';
	import { cn } from '../../../utils.js';

	type Props = {
		type?: 'single' | 'multiple';
		value?: string | string[];
		onValueChange?: (value: string | string[]) => void;
		disabled?: boolean;
		loop?: boolean;
		orientation?: 'horizontal' | 'vertical';
		class?: string;
		children?: Snippet;
	};

	let {
		type = 'single',
		value = $bindable<string | string[] | undefined>(),
		onValueChange,
		class: className,
		children,
		...restProps
	}: Props = $props();

	function updateSingleValue(nextValue: string) {
		value = nextValue;
		onValueChange?.(nextValue);
	}

	function updateMultipleValue(nextValue: string[]) {
		value = nextValue;
		onValueChange?.(nextValue);
	}
</script>

<div data-slot="accordion" class={cn('w-full', className)}>
	{#if type === 'multiple'}
		<AccordionPrimitive.Root
			type="multiple"
			value={Array.isArray(value) ? value : []}
			onValueChange={updateMultipleValue}
			{...restProps}
		>
			{@render children?.()}
		</AccordionPrimitive.Root>
	{:else}
		<AccordionPrimitive.Root
			type="single"
			value={typeof value === 'string' ? value : ''}
			onValueChange={updateSingleValue}
			{...restProps}
		>
			{@render children?.()}
		</AccordionPrimitive.Root>
	{/if}
</div>
