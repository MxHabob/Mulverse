<script lang="ts">
	import { Select as SelectPrimitive } from "../../../primitives/index.js";
	import { cn } from "../../../utils.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: SelectPrimitive.GroupProps = $props();
</script>

<SelectPrimitive.Group
	bind:ref
	data-slot="select-group"
	class={cn("scroll-my-1", className)}
	{...restProps}
/>
