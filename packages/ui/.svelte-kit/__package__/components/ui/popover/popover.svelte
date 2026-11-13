<script lang="ts">
import { Popover as PopoverPrimitive } from "../../../primitives/index.js";

let { open = $bindable(false), ...restProps }: PopoverPrimitive.RootProps =
  $props();
</script>

<PopoverPrimitive.Root bind:open {...restProps} />
