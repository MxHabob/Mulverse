<script lang="ts">
	import { Dialog as DialogPrimitive } from "../../../primitives/index.js";

	let {
		ref = $bindable(null),
		type = "button",
		...restProps
	}: DialogPrimitive.CloseProps = $props();
</script>

<DialogPrimitive.Close bind:ref data-slot="dialog-close" {type} {...restProps} />
