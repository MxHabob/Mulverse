<script lang="ts">
import type { Snippet } from "svelte";
import { Label } from "@mulverse/ui/components/ui/label";

let {
  label = "",
  error = "",
  required: _required = false,
  children,
}: {
  label?: string;
  error?: string;
  required?: boolean;
  children?: Snippet;
} = $props();
</script>

<div class="space-y-1.5">
  {#if label}
    <Label class="text-xs font-medium">{label}</Label>
  {/if}
  {#if children}
    {@render children()}
  {/if}
  {#if error}
    <p class="text-[11px] text-destructive">{error}</p>
  {/if}
</div>
