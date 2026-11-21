<script lang="ts">
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
    import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import { m } from '#lib/paraglide/messages.js';

  type Props = {
    darkTheme: boolean;
    locale: DashboardLocale;
    syncing: boolean;
    currentPage: string;
    onToggleTheme: () => void;
    onSync: () => void;
  };

  let { darkTheme, locale, syncing, currentPage, onToggleTheme, onSync }: Props = $props();
  const copy = $derived.by(() => {
    locale;
    return {
      title: m.dashboard_workspace_preferences(),
      appearance: m.dashboard_appearance(),
      darkMode: m.dashboard_dark_mode(),
      lightMode: m.dashboard_light_mode(),
      platformConnection: m.dashboard_platform_connection(),
      checkConnection: m.dashboard_check_connection(),
      currentPage: m.dashboard_current_page(),
    };
  });
</script>

<Card class="gap-0 overflow-hidden rounded-lg border-border bg-card">
  <CardHeader class="px-4 pt-4 pb-[9px]"><CardTitle class="text-xs font-semibold">{copy.title}</CardTitle></CardHeader>
  <CardContent class="px-4 pt-2 pb-4">
    <div class="flex justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground">
      <span>{copy.appearance}</span>
      <Button variant="outline" size="sm" aria-pressed={darkTheme} onclick={onToggleTheme}>{darkTheme ? copy.darkMode : copy.lightMode}</Button>
    </div>
    <div class="flex justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground">
      <span>{copy.platformConnection}</span>
      <Button variant="outline" size="sm" loading={syncing} onclick={onSync}>{copy.checkConnection}</Button>
    </div>
    <div class="flex justify-between gap-3.5 border-t border-border py-[11px] text-[10px] text-muted-foreground">
      <span>{copy.currentPage}</span>
      <span class="text-end text-foreground">{currentPage}</span>
    </div>
  </CardContent>
</Card>
