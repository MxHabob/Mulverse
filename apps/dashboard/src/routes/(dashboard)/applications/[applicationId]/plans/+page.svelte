<script lang="ts">
  import { page } from '$app/state';
  import ResourceListPage from '#lib/features/resources/resource-list-page.svelte';

  const applicationId = $derived(page.params.applicationId ?? '');
  const columns = [
    { key: 'name', label: 'Plan' },
    { key: 'stable_key', label: 'Identifier' },
    { key: 'entitlements_count', label: 'Entitlements' },
    { key: 'limits_count', label: 'Limits' },
    { key: 'display_order', label: 'Order' },
    { key: 'status', label: 'Status', status: true },
  ];
</script>

<ResourceListPage title="Plans" description="Commercial plans available for this application." resource="plans" {columns} {applicationId} />
