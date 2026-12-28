<script lang="ts">
import { Loader2 } from "@lucide/svelte";

let {
  size = "md",
  class: className = "",
}: { size?: "sm" | "md" | "lg" | number; class?: string } = $props();

const sizeClass = $derived(
  size === "sm" ? "size-4" : size === "lg" ? "size-7" : "size-5",
);
</script>

<Loader2 class={`animate-spin text-muted-foreground ${sizeClass} ${className}`} />
