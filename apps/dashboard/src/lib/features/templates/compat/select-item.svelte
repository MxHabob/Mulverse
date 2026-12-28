<script lang="ts">
import type { Snippet } from "svelte";
import { SelectItem as BaseSelectItem } from "@mulverse/ui/components/ui/select";

let {
  value,
  label,
  disabled = false,
  class: className,
  children,
}: {
  value: string;
  label?: string;
  disabled?: boolean;
  class?: string;
  children?: Snippet;
} = $props();
</script>

<BaseSelectItem
  {value}
  label={label ?? String(value)}
  {disabled}
  class={className}
>
  {#if children}
    {@render children()}
  {:else}
    {label ?? value}
  {/if}
</BaseSelectItem>
