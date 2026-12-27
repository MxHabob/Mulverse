<script lang="ts">
import ProjectLegalPage from "#lib/components/portfolio/project-legal-page.svelte";
import type { PageProps } from "./$types";

let { data }: PageProps = $props();
</script>

<ProjectLegalPage project={data.project} kind="privacy" />
