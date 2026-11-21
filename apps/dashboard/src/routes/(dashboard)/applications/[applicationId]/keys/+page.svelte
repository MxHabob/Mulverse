<script lang="ts">
  import { page } from '$app/state';
  import ResourceListPage from '#lib/components/pages/resource-list-page.svelte';

  const applicationId = $derived(page.params.applicationId ?? '');
  const columns = [
    { key: 'key_prefix', label: 'Key' },
    { key: 'key_type', label: 'Type' },
    { key: 'issued_to_customer_id', label: 'Customer' },
    { key: 'created_at', label: 'Created', date: true },
    { key: 'revoked_at', label: 'Revoked', date: true },
  ];
</script>

<ResourceListPage title="Application keys" description="Create and manage application activation keys." resource="keys" {columns} {applicationId} />
