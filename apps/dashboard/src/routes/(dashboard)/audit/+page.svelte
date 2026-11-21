<script lang="ts">
  import ResourceListPage from '#lib/features/resources/resource-list-page.svelte';

  const columns = [
    { key: 'action', label: 'Action' },
    { key: 'event_type', label: 'Event' },
    { key: 'resource_type', label: 'Resource' },
    { key: 'actor_id', label: 'Actor' },
    { key: 'timestamp', label: 'Date', date: true },
  ];
</script>

<ResourceListPage title="Audit log" description="Recent activity across your platform." resource="audit" {columns} />
