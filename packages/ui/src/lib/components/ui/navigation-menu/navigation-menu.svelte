<script lang="ts">
	import { NavigationMenu as NavigationMenuPrimitive } from '../../../primitives/index.js';
	import { cn } from '../../../utils.js';

	let {
		ref = $bindable(null),
		value = $bindable(''),
		class: className,
		...restProps
	}: NavigationMenuPrimitive.RootProps = $props();
</script>

<NavigationMenuPrimitive.Root
	bind:ref
	bind:value
	data-slot="navigation-menu"
	class={cn('relative z-[var(--z-index-dropdown)] flex max-w-max items-center', className)}
	{...restProps}
/>
