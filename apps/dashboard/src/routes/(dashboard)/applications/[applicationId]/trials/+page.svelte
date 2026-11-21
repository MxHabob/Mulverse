<script lang="ts">
  import { page } from '$app/state';
  import ResourceListPage from '#lib/features/resources/resource-list-page.svelte';

  const applicationId = $derived(page.params.applicationId ?? '');
  const columns = [
    { key: 'machine_label', label: 'Device' },
    { key: 'platform', label: 'Platform' },
    { key: 'trial_started_at', label: 'Started', date: true },
    { key: 'trial_expires_at', label: 'Expires', date: true },
    { key: 'status', label: 'Status', status: true },
  ];
</script>

<ResourceListPage title="Trials" description="Monitor trial registrations and expiry." resource="trials" {columns} {applicationId} />
