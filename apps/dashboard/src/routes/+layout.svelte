<script lang="ts">
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import { InteractionProvider } from '@mulverse/ui/interactions';
  import { uiPreferences } from '#lib/core/ui-preferences.svelte.js';
  import { m } from '#lib/paraglide/messages.js';
  import type { LayoutProps } from './$types';
  import '../index.css';

  let { children }: LayoutProps = $props();
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
</script>

<svelte:head>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <meta name="application-name" content={m.dashboard_application_name()} />
</svelte:head>

<InteractionProvider
  soundEnabled={uiPreferences.soundEnabled}
  soundVolume={uiPreferences.soundVolume}
>
  <QueryClientProvider client={queryClient}>
    {@render children()}
  </QueryClientProvider>
</InteractionProvider>
