<script lang="ts">
  import { page } from '$app/state';
  import ResourceListPage from '#lib/features/resources/resource-list-page.svelte';

  const applicationId = $derived(page.params.applicationId ?? '');
  const columns = [
    { key: 'id', label: 'License ID', id: true },
    { key: 'customer_id', label: 'Customer' },
    { key: 'issued_at', label: 'Issued', date: true },
    { key: 'valid_until', label: 'Valid until', date: true },
    { key: 'status', label: 'Status', status: true },
  ];
</script>

<ResourceListPage title="Licenses" description="Manage issued licenses and their validity." resource="licenses" {columns} {applicationId} />
