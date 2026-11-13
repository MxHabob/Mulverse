<script lang="ts">
	import { NavigationMenu as NavigationMenuPrimitive } from '../../../primitives/index.js';
	import { cn } from '../../../utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: NavigationMenuPrimitive.ViewportProps = $props();
</script>

<NavigationMenuPrimitive.Viewport
	bind:ref
	data-slot="navigation-menu-viewport"
	class={cn(
		'relative mt-2 h-[var(--bits-navigation-menu-viewport-height)] w-[var(--bits-navigation-menu-viewport-width)] overflow-hidden rounded-xl border border-border bg-popover shadow-floating',
		className
	)}
	{...restProps}
/>
