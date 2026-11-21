<script lang="ts">
  import { InteractionProvider } from '@mulverse/ui/interactions';
  import { m } from '#lib/paraglide/messages.js';
  import type { LayoutProps } from './$types';
  import '../index.css';

  let { children }: LayoutProps = $props();
</script>

<svelte:head>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <meta name="application-name" content={m.dashboard_application_name()} />
</svelte:head>

<InteractionProvider>
  {@render children()}
</InteractionProvider>
