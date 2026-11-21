<script lang="ts">
  import { page } from '$app/state';
  import ResourceListPage from '#lib/features/resources/resource-list-page.svelte';

  const applicationId = $derived(page.params.applicationId ?? '');
  const columns = [
    { key: 'name', label: 'Customer' },
    { key: 'slug', label: 'Slug' },
    { key: 'created_at', label: 'Added', date: true },
    { key: 'status', label: 'Status', status: true },
  ];
</script>

<ResourceListPage title="Customers" description="Customers connected to this application." resource="customers" {columns} {applicationId} />
