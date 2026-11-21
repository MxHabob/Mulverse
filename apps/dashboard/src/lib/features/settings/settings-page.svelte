<script lang="ts">
  import { page } from '$app/state';
  import { getContext } from 'svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import ProfileSettingsCard from '#lib/features/settings/profile-settings-card.svelte';
  import WorkspacePreferencesCard from '#lib/features/settings/workspace-preferences-card.svelte';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const user = $derived(dashboard.state.user);
  const locale = $derived(dashboard.state.locale.current);
  const title = $derived.by(() => {
    locale;
    return m.dashboard_settings();
  });
</script>

<svelte:head><title>{title} · Mulverse</title></svelte:head>

<section class="mb-[26px] flex items-end justify-between gap-5 max-[760px]:mb-5 max-[760px]:items-start">
  <h1 class="m-0 text-[23px] font-semibold leading-[1.25] tracking-[-0.035em] max-[760px]:text-[21px] rtl:tracking-normal">{title}</h1>
</section>
<div class="grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
  <ProfileSettingsCard
    {user}
    {locale}
    onToggleLocale={dashboard.toggleLocale}
    onLogout={dashboard.logout}
  />
  <WorkspacePreferencesCard
    darkTheme={dashboard.state.darkTheme}
    {locale}
    syncing={dashboard.state.syncing}
    currentPage={page.url.pathname}
    onToggleTheme={dashboard.toggleTheme}
    onSync={dashboard.syncPlatform}
  />
</div>
