<script lang="ts">
  import { InteractionProvider } from "@mulverse/ui/interactions";
  import type { LayoutProps } from "./$types";
  import LabShell from "#lib/components/lab-shell.svelte";
  import "../index.css";

  let { children }: LayoutProps = $props();
</script>

<InteractionProvider>
  <LabShell>
    {@render children()}
  </LabShell>
</InteractionProvider>
