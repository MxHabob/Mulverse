<script lang="ts">
import { page } from "$app/state";
import TemplateStudio from "#lib/features/templates/template-studio.svelte";

const templateId = $derived(page.params.templateId ?? "");
</script>

{#if templateId}
  <TemplateStudio orgId="mulverse" {templateId} />
{/if}
