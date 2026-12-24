<script lang="ts">
import { QueryClient, QueryClientProvider } from "@tanstack/svelte-query";
import { InteractionProvider } from "@mulverse/ui/interactions";
import { uiPreferences } from "#lib/core/ui-preferences.svelte.js";
import { m } from "#lib/paraglide/messages.js";
import type { LayoutProps } from "./$types";
import "../index.css";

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
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" sizes="any" />
  <link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96" />
  <link rel="icon" type="image/png" href="/favicon-48x48.png" sizes="48x48" />
  <link rel="icon" type="image/x-icon" href="/favicon.ico" sizes="32x32" />
  <meta name="application-name" content={m.dashboard_application_name()} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Mulverse Dashboard" />
  <meta property="og:title" content="Mulverse Dashboard" />
  <meta property="og:image" content="https://dashboard.mulverse.com/brand/mulverse-og.png" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Mulverse Dashboard" />
  <meta name="twitter:image" content="https://dashboard.mulverse.com/brand/mulverse-og.png" />
</svelte:head>

<InteractionProvider
  soundEnabled={uiPreferences.soundEnabled}
  soundVolume={uiPreferences.soundVolume}
>
  <QueryClientProvider client={queryClient}>
    {@render children()}
  </QueryClientProvider>
</InteractionProvider>
