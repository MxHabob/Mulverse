<script lang="ts">
  import type { LayoutProps } from "./$types";
  import LabShell from "#lib/components/lab-shell.svelte";
  import "../index.css";

  let { children }: LayoutProps = $props();
</script>

<LabShell>
  {@render children()}
</LabShell>
