<script lang="ts">
import { fly } from "svelte/transition";
import { Info } from "@lucide/svelte";
import { Button } from "@mulverse/ui/components/ui/button";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  open: boolean;
  saving?: boolean;
  label?: string;
  resetLabel?: string;
  saveLabel?: string;
  onReset: () => void;
  onSave: () => void;
};

let {
  open,
  saving = false,
  label = m.dashboard_unsaved_changes(),
  resetLabel = m.dashboard_fleet_reset(),
  saveLabel = m.dashboard_save(),
  onReset,
  onSave,
}: Props = $props();
</script>

{#if open}
  <div
    class="pointer-events-none fixed inset-x-0 bottom-5 z-[var(--z-index-toast)] flex justify-center px-4"
    transition:fly={{ y: 14, duration: 160 }}
  >
    <div
      class="pointer-events-auto flex items-center gap-3 rounded-xl border border-border/80 bg-popover/95 px-3 py-1.5 shadow-xl backdrop-blur-md"
      role="status"
      aria-live="polite"
    >
      <div class="flex items-center gap-2 text-xs font-medium text-foreground">
        <Info size={15} class="shrink-0 text-muted-foreground" />
        <span class="whitespace-nowrap">{label}</span>
      </div>
      <div class="flex items-center gap-1.5">
        <Button
          type="button"
          variant="destructive"
          size="xs"
          class="h-7 rounded-md px-2.5 text-xs font-medium"
          disabled={saving}
          onclick={onReset}
        >
          {resetLabel}
        </Button>
        <Button
          type="button"
          variant="default"
          size="xs"
          class="h-7 rounded-md px-3 text-xs font-medium"
          loading={saving}
          onclick={onSave}
        >
          {saveLabel}
        </Button>
      </div>
    </div>
  </div>
{/if}
