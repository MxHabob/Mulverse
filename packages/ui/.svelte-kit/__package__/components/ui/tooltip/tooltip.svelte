<script lang="ts" generics="T = never">
	import { Tooltip as TooltipPrimitive } from "../../../primitives/index.js";

	let { open = $bindable(false), ...restProps }: TooltipPrimitive.RootProps<T> = $props();
</script>

<TooltipPrimitive.Root bind:open {...restProps} />
