<script lang="ts">
	import { Dialog as SheetPrimitive } from '../../../primitives/index.js';

	let { ...restProps }: SheetPrimitive.PortalProps = $props();
</script>

<SheetPrimitive.Portal {...restProps} />
