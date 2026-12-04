<script lang="ts">
  import { onMount } from 'svelte';
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import { InteractionProvider } from '@mulverse/ui/interactions';
  import { uiPreferences } from '#lib/core/ui-preferences.svelte.js';
  import DashboardFluidField from '#lib/shell/dashboard-fluid-field.svelte';
  import DashboardScrollbar from '#lib/shell/dashboard-scrollbar.svelte';
  import { m } from '#lib/paraglide/messages.js';
  import type { LayoutProps } from './$types';
  import '../index.css';

  let { children }: LayoutProps = $props();
  let tabHidden = $state(false);

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });

  onMount(() => {
    const onVisibilityChange = () => {
      tabHidden = document.hidden;
    };
    tabHidden = document.hidden;
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  });
</script>

<svelte:head>
  <meta name="application-name" content={m.dashboard_application_name()} />
</svelte:head>

<InteractionProvider
  soundEnabled={uiPreferences.soundEnabled}
  soundVolume={uiPreferences.soundVolume}
>
  <QueryClientProvider client={queryClient}>
    <div class="dash-shell" data-tab-hidden={tabHidden ? 'true' : undefined}>
      <div class="dash-content">
        {@render children()}
      </div>
      <DashboardFluidField paused={tabHidden} />
      <DashboardScrollbar paused={tabHidden} />
      <div class="dash-grain" aria-hidden="true"></div>
    </div>
  </QueryClientProvider>
</InteractionProvider>
