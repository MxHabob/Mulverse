<script lang="ts">
  import { page } from '$app/state';
  import ApplicationKeysPage from '#lib/components/pages/application-keys-page.svelte';

  const applicationId = $derived(page.params.applicationId ?? '');
</script>

<ApplicationKeysPage {applicationId} />
