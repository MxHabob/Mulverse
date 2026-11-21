<script lang="ts">
  import ResourceListPage from '#lib/features/resources/resource-list-page.svelte';

  const columns = [
    { key: 'first_name', label: 'Name', person: true },
    { key: 'work_email', label: 'Work email' },
    { key: 'job_title', label: 'Role' },
    { key: 'hire_date', label: 'Hired', date: true },
    { key: 'employment_status', label: 'Status', status: true },
  ];
</script>

<ResourceListPage title="Internal teams" description="Manage your internal organization." resource="company" {columns} />
