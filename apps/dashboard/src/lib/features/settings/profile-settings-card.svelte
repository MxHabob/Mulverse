<script lang="ts">
  import type { User } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import { m } from '#lib/paraglide/messages.js';

  type Props = {
    user: User | null;
    locale: DashboardLocale;
    onToggleLocale: () => void;
    onLogout: () => void;
  };

  let { user, locale, onToggleLocale, onLogout }: Props = $props();
  const copy = $derived.by(() => {
    locale;
    return {
      personalProfile: m.dashboard_personal_profile(),
      workspaceMember: m.dashboard_workspace_member(),
      emailUnavailable: m.dashboard_email_unavailable(),
      accountId: m.dashboard_account_id(),
      language: m.dashboard_locale(),
      session: m.dashboard_session(),
      signOut: m.dashboard_sign_out(),
      selectedLanguage: locale === 'en' ? m.language_english() : m.language_arabic(),
      nextLanguage: locale === 'en' ? m.language_arabic() : m.language_english(),
    };
  });
</script>

<Card class="gap-0 overflow-hidden rounded-lg border-border bg-card">
  <CardHeader class="px-4 pt-4 pb-[9px]"><CardTitle class="text-xs font-semibold">{copy.personalProfile}</CardTitle></CardHeader>
  <CardContent class="px-4 pt-2 pb-4">
    <div class="flex items-center gap-[11px] pt-[7px] pb-3.5">
      <span class="grid size-[37px] place-items-center rounded-full border border-border bg-accent text-[13px] font-semibold text-primary">{(user?.first_name || user?.email || 'U').slice(0, 1).toUpperCase()}</span>
      <div>
        <strong class="text-[11px] font-semibold">{[user?.first_name, user?.last_name].filter(Boolean).join(' ') || copy.workspaceMember}</strong>
        <p class="mt-1 mb-0 text-[10px] text-muted-foreground">{user?.email || copy.emailUnavailable}</p>
      </div>
    </div>
    <div class="flex justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground">
      <span>{copy.accountId}</span>
      <code class="max-w-[58%] overflow-hidden text-ellipsis text-muted-foreground">{user?.id || '—'}</code>
    </div>
    <div class="flex justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground">
      <span>{copy.language}</span>
      <div class="flex items-center gap-[7px] text-foreground">
        <span>{copy.selectedLanguage}</span>
        <Button variant="outline" size="sm" onclick={onToggleLocale}>{copy.nextLanguage}</Button>
      </div>
    </div>
    <div class="flex justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground">
      <span>{copy.session}</span>
      <Button variant="outline" size="sm" onclick={onLogout}>{copy.signOut}</Button>
    </div>
  </CardContent>
</Card>
