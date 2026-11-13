<script lang="ts">
	import { Dialog as DialogPrimitive } from "../../../primitives/index.js";

	let { ...restProps }: DialogPrimitive.PortalProps = $props();
</script>

<DialogPrimitive.Portal {...restProps} />
