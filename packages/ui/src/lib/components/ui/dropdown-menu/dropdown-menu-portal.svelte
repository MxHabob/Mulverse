<script lang="ts">
	import { DropdownMenu as DropdownMenuPrimitive } from "../../../primitives/index.js";

	let { ...restProps }: DropdownMenuPrimitive.PortalProps = $props();
</script>

<DropdownMenuPrimitive.Portal {...restProps} />
