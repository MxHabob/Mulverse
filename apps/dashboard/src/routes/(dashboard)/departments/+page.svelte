<script lang="ts">
  import ResourceListPage from '#lib/features/resources/resource-list-page.svelte';

  const columns = [
    { key: 'name', label: 'Department' },
    { key: 'code', label: 'Code' },
    { key: 'description', label: 'Description' },
    { key: 'status', label: 'Status', status: true },
    { key: 'created_at', label: 'Created', date: true },
  ];
</script>

<ResourceListPage title="Departments" description="Organize platform teams and assign resources." resource="departments" {columns} />
