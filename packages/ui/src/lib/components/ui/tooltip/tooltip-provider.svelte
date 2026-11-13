<script lang="ts">
	import { Tooltip as TooltipPrimitive } from "../../../primitives/index.js";

	let { delayDuration = 0, ...restProps }: TooltipPrimitive.ProviderProps = $props();
</script>

<TooltipPrimitive.Provider {delayDuration} {...restProps} />
