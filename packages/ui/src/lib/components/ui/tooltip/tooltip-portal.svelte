<script lang="ts">
	import { Tooltip as TooltipPrimitive } from "../../../primitives/index.js";

	let { ...restProps }: TooltipPrimitive.PortalProps = $props();
</script>

<TooltipPrimitive.Portal {...restProps} />
