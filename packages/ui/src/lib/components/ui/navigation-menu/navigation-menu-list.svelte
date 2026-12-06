<script lang="ts">
import { NavigationMenu as NavigationMenuPrimitive } from "../../../primitives/index.js";
import { cn } from "../../../utils.js";

let {
  ref = $bindable(null),
  class: className,
  ...restProps
}: NavigationMenuPrimitive.ListProps = $props();
</script>

<NavigationMenuPrimitive.List
	bind:ref
	data-slot="navigation-menu-list"
	class={cn('m-0 flex list-none items-center gap-1 p-0', className)}
	{...restProps}
/>
