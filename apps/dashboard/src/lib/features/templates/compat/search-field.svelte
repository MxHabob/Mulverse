<script lang="ts">
import { Input } from "@mulverse/ui/components/ui/input";
import { Search } from "@lucide/svelte";

let {
  value = $bindable(""),
  placeholder = "Search...",
  class: className = "",
  containerClass = "",
}: {
  value?: string;
  placeholder?: string;
  class?: string;
  containerClass?: string;
} = $props();
</script>

<div class={`relative ${containerClass} ${className}`}>
  <Search class="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
  <Input bind:value {placeholder} class="ps-8" />
</div>
