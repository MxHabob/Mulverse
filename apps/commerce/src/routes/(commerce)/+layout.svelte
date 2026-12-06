<script lang="ts">
  import { onMount, setContext } from 'svelte';
  import { page } from '$app/state';
  import type { LayoutProps } from './$types';
  import CommerceShell from '#lib/shell/commerce-shell.svelte';
  import { createCommerceController } from '#lib/core/dashboard-controller.svelte.js';
  import { DASHBOARD_CONTEXT } from '#lib/core/dashboard-context.js';
  import { resolveCommerceResource, resolveCommerceTitle } from '#lib/routes.js';
  import { m } from '#lib/paraglide/messages.js';

  let { children }: LayoutProps = $props();
  const controller = createCommerceController();
  setContext(DASHBOARD_CONTEXT, controller.context);

  const activePath = $derived(page.url.pathname);
  const resource = $derived(resolveCommerceResource(activePath));
  const title = $derived.by(() => {
    controller.state.locale.current;
    return resolveCommerceTitle(resource);
  });

  onMount(controller.mount);
</script>

<svelte:head>
  <title>{title} · {m.dashboard_application_name()}</title>
</svelte:head>

<CommerceShell state={controller.state} {activePath}>
  {@render children()}
</CommerceShell>
