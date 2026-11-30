<script lang="ts">
  import { ArrowUpRight, Box, Pencil, Trash2 } from '@lucide/svelte';
  import type { Application, ApplicationDashboard } from '@mulverse/sdk';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Link } from '@mulverse/ui/components/ui/link';
  import { m } from '#lib/paraglide/messages.js';
  import { translateStatus } from '#lib/localization.js';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';

  type Props = {
    summary: ApplicationDashboard;
    locale: DashboardLocale;
    labels: {
      active: string;
      updated: string;
      customers: string;
      plans: string;
      licenses: string;
    };
    onEdit: (application: Application) => void;
    onDelete: (application: Application) => void;
  };

  let { summary, locale, labels, onEdit, onDelete }: Props = $props();
  const application = $derived(summary.application);
  const metrics = $derived([
    { label: labels.customers, value: summary.metrics.customers },
    { label: labels.plans, value: summary.metrics.plans },
    { label: labels.licenses, value: summary.metrics.licenses },
  ]);
  const status = $derived(translateStatus(application.status, locale));

  function formatUpdatedAt(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const dateLocale = locale === 'ar' ? 'ar' : 'en';
    return `${labels.updated} ${date.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }
</script>

<div class="relative">
  <Link
    class="group block rounded-xl no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover:no-underline"
    variant="secondary"
    href={`/applications/${encodeURIComponent(application.id)}`}
  >
    <Card class="min-h-[216px] gap-0 border-border bg-card">
      <CardHeader class="flex min-h-[58px] grid-cols-[auto_1fr_auto] items-center gap-2.5 pe-20">
        <span class="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-background text-muted-foreground"><Box size={17} /></span>
        <code class="min-w-0 truncate font-mono text-[11px] text-muted-foreground">{application.stable_key || application.slug}</code>
        <ArrowUpRight size={16} class="text-muted-foreground" />
      </CardHeader>
      <CardContent class="flex-1 pt-4">
        <div class="flex items-center justify-between gap-2">
          <CardTitle class="truncate text-[15px] font-semibold">{application.name}</CardTitle>
          <Badge variant={application.status === 'active' ? 'default' : 'secondary'}>{status || labels.active}</Badge>
        </div>
        <div class="mt-5 grid grid-cols-3 gap-2 border-t border-border pt-3">
          {#each metrics as metric (metric.label)}
            <div class="min-w-0">
              <span class="block truncate text-[10px] text-muted-foreground">{metric.label}</span>
              <strong class="mt-1 block text-sm font-semibold">{metric.value}</strong>
            </div>
          {/each}
        </div>
      </CardContent>
      <CardFooter class="min-h-10 text-[11px] text-muted-foreground">{formatUpdatedAt(application.updated_at)}</CardFooter>
    </Card>
  </Link>
  <div class="absolute end-2 top-2 z-10 flex items-center gap-1">
    <Button variant="ghost" size="icon" aria-label={m.dashboard_edit_application()} onclick={() => onEdit(application)}><Pencil size={14} /></Button>
    <Button variant="ghost" size="icon" aria-label={m.dashboard_delete_application_action()} onclick={() => onDelete(application)}><Trash2 size={14} /></Button>
  </div>
</div>
