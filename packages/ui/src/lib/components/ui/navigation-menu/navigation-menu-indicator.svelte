<script lang="ts">
	import { NavigationMenu as NavigationMenuPrimitive } from '../../../primitives/index.js';
	import { cn } from '../../../utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: NavigationMenuPrimitive.IndicatorProps = $props();
</script>

<NavigationMenuPrimitive.Indicator
	bind:ref
	data-slot="navigation-menu-indicator"
	class={cn('top-full flex h-2 items-end justify-center overflow-hidden', className)}
	{...restProps}
/>
