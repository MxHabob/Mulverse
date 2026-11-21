<script lang="ts">
  import ResourceListPage from '#lib/features/resources/resource-list-page.svelte';

  const columns = [
    { key: 'name', label: 'Customer' },
    { key: 'slug', label: 'Slug' },
    { key: 'created_at', label: 'Added', date: true },
    { key: 'status', label: 'Status', status: true },
  ];
</script>

<ResourceListPage title="Customers" description="Organizations connected to your applications." resource="customers" {columns} createKind="customers" />
