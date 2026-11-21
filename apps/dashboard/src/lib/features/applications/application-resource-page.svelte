<script lang="ts">
  import { page } from '$app/state';
  import { m } from '#lib/paraglide/messages.js';
  import ResourceListPage from '#lib/features/resources/resource-list-page.svelte';
  import { getApplicationResourcePage } from '#lib/features/resources/resource-pages.js';

  const applicationId = $derived(page.params.applicationId ?? '');
  const instanceId = $derived(page.params.instanceId ?? '');
  const resourcePage = $derived(getApplicationResourcePage(page.params.resource ?? ''));
</script>

{#if resourcePage}
  <ResourceListPage
    title={resourcePage.title}
    description={resourcePage.description}
    resource={resourcePage.resource}
    columns={resourcePage.columns}
    {applicationId}
    {instanceId}
  />
{:else}
  <h1 class="text-xl font-semibold">{m.dashboard_not_found()}</h1>
{/if}
