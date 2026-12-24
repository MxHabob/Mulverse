<script lang="ts">
import { onMount } from "svelte";
import { QueryClient, QueryClientProvider } from "@tanstack/svelte-query";
import { InteractionProvider } from "@mulverse/ui/interactions";
import { uiPreferences } from "#lib/core/ui-preferences.svelte.js";
import DashboardFluidField from "#lib/shell/dashboard-fluid-field.svelte";
import DashboardScrollbar from "#lib/shell/dashboard-scrollbar.svelte";
import { m } from "#lib/paraglide/messages.js";
import type { LayoutProps } from "./$types";
import "../app.css";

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
  document.addEventListener("visibilitychange", onVisibilityChange);
  return () => {
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
});
</script>

<svelte:head>
  <meta name="application-name" content={m.dashboard_application_name()} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Mulverse Commerce" />
  <meta property="og:title" content="Mulverse Commerce" />
  <meta property="og:image" content="https://commerce.mulverse.com/brand/mulverse-og.png" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Mulverse Commerce" />
  <meta name="twitter:image" content="https://commerce.mulverse.com/brand/mulverse-og.png" />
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
