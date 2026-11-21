<script lang="ts">
  import { page } from '$app/state';
  import ResourceListPage from '#lib/features/resources/resource-list-page.svelte';

  const applicationId = $derived(page.params.applicationId ?? '');
  const columns = [
    { key: 'version', label: 'Version' },
    { key: 'channel_id', label: 'Channel' },
    { key: 'created_at', label: 'Created', date: true },
    { key: 'published_at', label: 'Published', date: true },
    { key: 'status', label: 'Status', status: true },
  ];
</script>

<ResourceListPage title="Releases" description="Track application versions and delivery channels." resource="releases" {columns} {applicationId} />
