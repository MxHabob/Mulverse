<script lang="ts">
  import { page } from '$app/state';
  import { getContext } from 'svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import { m } from '#lib/paraglide/messages.js';
  import type { User } from '@mulverse/sdk';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/dashboard-context.js';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const user = $derived(dashboard.state.user as User | null);
  const copy = $derived.by(() => {
    dashboard.state.locale.current;
    return {
      title: m.dashboard_settings(),
      personalProfile: m.dashboard_personal_profile(),
      workspacePreferences: m.dashboard_workspace_preferences(),
      accountId: m.dashboard_account_id(),
      language: m.dashboard_locale(),
      session: m.dashboard_session(),
      appearance: m.dashboard_appearance(),
      darkMode: m.dashboard_dark_mode(),
      lightMode: m.dashboard_light_mode(),
      platformConnection: m.dashboard_platform_connection(),
      checkConnection: m.dashboard_check_connection(),
      currentPage: m.dashboard_current_page(),
      signOut: m.dashboard_sign_out(),
      member: m.dashboard_workspace_member(),
      emailUnavailable: m.dashboard_email_unavailable(),
      selectedLanguage: dashboard.state.locale.current === 'en' ? m.language_english() : m.language_arabic(),
      nextLanguage: dashboard.state.locale.current === 'en' ? m.language_arabic() : m.language_english(),
    };
  });
</script>

<svelte:head><title>{copy.title} · Mulverse</title></svelte:head>

<section class="mb-[26px] flex items-end justify-between gap-5 max-[760px]:mb-5 max-[760px]:items-start">
  <div><h1 class="m-0 text-[23px] font-semibold leading-[1.25] tracking-[-0.035em] max-[760px]:text-[21px] rtl:tracking-normal">{copy.title}</h1></div>
</section>
<div class="grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
  <Card class="gap-0 overflow-hidden rounded-lg border-border bg-card">
    <CardHeader class="px-4 pt-4 pb-[9px]"><CardTitle class="text-xs font-semibold">{copy.personalProfile}</CardTitle></CardHeader>
    <CardContent class="px-4 pt-2 pb-4">
      <div class="flex items-center gap-[11px] pt-[7px] pb-3.5"><span class="grid size-[37px] place-items-center rounded-full border border-border bg-accent text-[13px] font-semibold text-primary">{(user?.first_name || user?.email || 'U').slice(0, 1).toUpperCase()}</span><div><strong class="text-[11px] font-semibold">{[user?.first_name, user?.last_name].filter(Boolean).join(' ') || copy.member}</strong><p class="mt-1 mb-0 text-[10px] text-muted-foreground">{user?.email || copy.emailUnavailable}</p></div></div>
      <div class="flex justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground"><span>{copy.accountId}</span><code class="max-w-[58%] overflow-hidden text-ellipsis text-muted-foreground">{user?.id || '—'}</code></div>
      <div class="flex justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground"><span>{copy.language}</span><div class="flex items-center gap-[7px] text-foreground"><span>{copy.selectedLanguage}</span><Button variant="outline" size="sm" onclick={dashboard.toggleLocale}>{copy.nextLanguage}</Button></div></div>
      <div class="flex justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground"><span>{copy.session}</span><Button variant="outline" size="sm" onclick={dashboard.logout}>{copy.signOut}</Button></div>
    </CardContent>
  </Card>
  <Card class="gap-0 overflow-hidden rounded-lg border-border bg-card">
    <CardHeader class="px-4 pt-4 pb-[9px]"><CardTitle class="text-xs font-semibold">{copy.workspacePreferences}</CardTitle></CardHeader>
    <CardContent class="px-4 pt-2 pb-4">
      <div class="flex justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground"><span>{copy.appearance}</span><Button variant="outline" size="sm" aria-pressed={dashboard.state.darkTheme} onclick={dashboard.toggleTheme}>{dashboard.state.darkTheme ? copy.darkMode : copy.lightMode}</Button></div>
      <div class="flex justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground"><span>{copy.platformConnection}</span><Button variant="outline" size="sm" loading={dashboard.state.syncing} onclick={dashboard.syncPlatform}>{copy.checkConnection}</Button></div>
      <div class="flex justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground"><span>{copy.currentPage}</span><span class="text-end text-foreground">{page.url.pathname}</span></div>
    </CardContent>
  </Card>
</div>
