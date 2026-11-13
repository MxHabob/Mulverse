<script lang="ts">
import { Popover as PopoverPrimitive } from "../../../primitives/index.js";

let { ...restProps }: PopoverPrimitive.PortalProps = $props();
</script>

<PopoverPrimitive.Portal {...restProps} />
