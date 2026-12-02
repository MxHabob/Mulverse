<script lang="ts">
  import { page } from '$app/state';
  import ApplicationResourcePage from '#lib/features/applications/application-resource-page.svelte';

  const applicationId = $derived(page.params.applicationId ?? '');
</script>

<ApplicationResourcePage {applicationId} resource="editions" />
