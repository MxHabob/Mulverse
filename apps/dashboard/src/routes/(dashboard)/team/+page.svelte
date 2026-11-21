<script lang="ts">
  import ResourceListPage from '#lib/features/resources/resource-list-page.svelte';

  const columns = [
    { key: 'first_name', label: 'Name', person: true },
    { key: 'email', label: 'Email' },
    { key: 'created_at', label: 'Joined', date: true },
    { key: 'status', label: 'Status', status: true },
  ];
</script>

<ResourceListPage title="Team members" description="People who can access your workspace." resource="users" {columns} />
