<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { m } from '#lib/paraglide/messages.js';
  import ResourceListPage from '#lib/features/resources/resource-list-page.svelte';
  import { getApplicationResourcePage } from '#lib/features/resources/resource-pages.js';

  type Props = {
    resourceSlug?: string;
  };

  let { resourceSlug }: Props = $props();
  const applicationId = $derived(page.params.applicationId ?? '');
  const instanceId = $derived(page.params.instanceId ?? '');
  const resourcePage = $derived(getApplicationResourcePage(resourceSlug ?? page.params.resource ?? ''));

  $effect(() => {
    if (instanceId && resourcePage && ['plans', 'entitlements', 'limits', 'releases'].includes(resourcePage.resource)) {
      void goto(
        `/applications/${encodeURIComponent(applicationId)}/${resourcePage.resource}`,
        { replaceState: true },
      );
    }
  });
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
