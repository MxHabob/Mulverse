<script lang="ts">
  import ResourceListPage from '#lib/features/resources/resource-list-page.svelte';

  const columns = [
    { key: 'first_name', label: 'Name', person: true },
    { key: 'email', label: 'Email' },
    { key: 'created_at', label: 'Joined', date: true },
    { key: 'status', label: 'Status', status: true },
  ];
</script>

<ResourceListPage title="Platform users" description="Manage accounts that can access the platform." resource="users" {columns} />
