<script lang="ts">
import type { Snippet } from "svelte";
import { Select as BaseSelect } from "@mulverse/ui/components/ui/select";

let {
  type = "single",
  value = $bindable(""),
  items = [],
  onValueChange,
  disabled = false,
  children,
}: {
  type?: "single" | "multiple";
  value?: string | string[];
  items?: { value: string; label: string; disabled?: boolean }[];
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  children?: Snippet;
} = $props();
</script>

<BaseSelect
  type={type as "single"}
  bind:value={value as string}
  {items}
  {onValueChange}
  {disabled}
>
  {#if children}
    {@render children()}
  {/if}
</BaseSelect>
