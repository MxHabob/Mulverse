<script lang="ts">
	import { Select as SelectPrimitive } from "../../../primitives/index.js";

	let { ...restProps }: SelectPrimitive.PortalProps = $props();
</script>

<SelectPrimitive.Portal {...restProps} />
