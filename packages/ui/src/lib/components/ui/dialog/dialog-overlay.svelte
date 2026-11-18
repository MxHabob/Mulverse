<script lang="ts">
	import { Dialog as DialogPrimitive } from "../../../primitives/index.js";
	import { cn } from "../../../utils.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: DialogPrimitive.OverlayProps = $props();
</script>

<DialogPrimitive.Overlay
	bind:ref
	data-slot="dialog-overlay"
	class={cn("fixed inset-0 isolate z-[var(--z-index-modal)] bg-overlay/25 backdrop-blur-sm duration-75 data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0", className)}
	{...restProps}
/>
