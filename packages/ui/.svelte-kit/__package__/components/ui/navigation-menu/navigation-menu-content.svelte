<script lang="ts">
	import { NavigationMenu as NavigationMenuPrimitive } from '../../../primitives/index.js';
	import { cn } from '../../../utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: NavigationMenuPrimitive.ContentProps = $props();
</script>

<NavigationMenuPrimitive.Content
	bind:ref
	data-slot="navigation-menu-content"
	class={cn(
		'absolute left-0 top-full mt-2 min-w-56 rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-floating',
		className
	)}
	{...restProps}
/>
