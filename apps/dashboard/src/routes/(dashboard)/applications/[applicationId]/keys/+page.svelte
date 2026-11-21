<script lang="ts">
  import { page } from '$app/state';
  import ApplicationKeysPage from '#lib/features/application-keys/application-keys-page.svelte';

  const applicationId = $derived(page.params.applicationId ?? '');
</script>

<ApplicationKeysPage {applicationId} />
