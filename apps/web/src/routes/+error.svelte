<script lang="ts">
import { page } from "$app/state";
import NotFoundPage from "#lib/components/portfolio/not-found-page.svelte";
import SystemErrorPage from "#lib/components/portfolio/system-error-page.svelte";
</script>

{#if page.status === 404}
	<NotFoundPage />
{:else}
	<SystemErrorPage status={page.status || 500} />
{/if}
