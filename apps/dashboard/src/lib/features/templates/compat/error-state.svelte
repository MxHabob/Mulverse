<script lang="ts">
import { Button } from "@mulverse/ui/components/ui/button";

let {
  title = "Error",
  message = "",
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
} = $props();
</script>

<div class="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card p-8 text-center">
  <p class="text-sm font-semibold text-foreground">{title}</p>
  {#if message}
    <p class="text-xs text-muted-foreground">{message}</p>
  {/if}
  {#if onRetry}
    <Button size="sm" variant="outline" onclick={onRetry}>Retry</Button>
  {/if}
</div>
