<script lang="ts">
  import { page } from '$app/state';
  import MfaSecuritySection from '@mulverse/auth/components/mfa-security-section.svelte';
  import { getContext } from 'svelte';
  import { auth } from '#lib/core/auth.js';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import ProfileSettingsCard from '#lib/features/settings/profile-settings-card.svelte';
  import WorkspacePreferencesCard from '#lib/features/settings/workspace-preferences-card.svelte';
  import { m } from '#lib/paraglide/messages.js';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const user = $derived(dashboard.state.user);
  const locale = $derived(dashboard.state.locale.current);
  const title = $derived.by(() => {
    locale;
    return m.dashboard_settings();
  });
</script>

<svelte:head><title>{title} · Mulverse</title></svelte:head>

<section class="mb-6">
  <h1 class="m-0 text-xl font-semibold tracking-tight">{title}</h1>
</section>

<div class="grid grid-cols-2 gap-5 max-[820px]:grid-cols-1">
  <ProfileSettingsCard
    {user}
    {locale}
    onToggleLocale={dashboard.toggleLocale}
    onLogout={dashboard.logout}
  />
  <MfaSecuritySection
    {auth}
    {user}
    onNotify={dashboard.notify}
  />
  <div class="col-span-2 max-[820px]:col-span-1">
    <WorkspacePreferencesCard
      darkTheme={dashboard.state.darkTheme}
      {locale}
      syncing={dashboard.state.syncing}
      currentPage={page.url.pathname}
      onToggleTheme={dashboard.toggleTheme}
      onSync={dashboard.syncPlatform}
    />
  </div>
</div>
