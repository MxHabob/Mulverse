<script lang="ts">
  import { createQuery } from '@tanstack/svelte-query';
  import { ArrowUpRight, Box, Plus } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { m } from '#lib/paraglide/messages.js';
  import { translateStatus } from '#lib/localization.js';
  import { getContext } from 'svelte';
  import { applicationsQueryOptions } from '#lib/queries.js';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/dashboard-context.js';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const copy = $derived.by(() => {
    dashboard.state.locale.current;
    return {
      title: m.dashboard_applications_title(),
      intro: m.dashboard_applications_intro(),
      createApplication: m.dashboard_create_application(),
      loading: m.dashboard_loading_applications(),
      noApplications: m.dashboard_no_applications_yet(),
      createFirstApplication: m.dashboard_create_first_application(),
      tryAgain: m.dashboard_try_again(),
      couldNotLoad: m.dashboard_could_not_load_applications(),
      active: m.dashboard_active(),
      updated: m.dashboard_updated(),
    };
  });
  const applicationsQuery = createQuery(() => applicationsQueryOptions());
  const applications = $derived(applicationsQuery.data ?? []);
  const loading = $derived(applicationsQuery.isPending);
  const error = $derived(
    applicationsQuery.error instanceof Error
      ? applicationsQuery.error.message
      : applicationsQuery.isError ? copy.couldNotLoad : '',
  );

  function display(value: unknown): string {
    return typeof value === 'string' ? value : '';
  }

  function formatUpdatedAt(value: unknown): string {
    if (typeof value !== 'string') return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const locale = dashboard.state.locale.current === 'ar' ? 'ar' : 'en';
    return `${copy.updated} ${date.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }

  function load(): void {
    void applicationsQuery.refetch();
  }
</script>

<svelte:head>
  <title>{copy.title} · Mulverse</title>
  <meta name="description" content={copy.intro} />
</svelte:head>

<section class="mb-9 flex items-center justify-between gap-4 max-[811px]:mb-6 max-[811px]:flex-wrap">
  <h1 class="m-0 text-2xl font-semibold leading-tight tracking-[-0.035em] rtl:tracking-normal">{copy.title}</h1>
  <Button onclick={() => dashboard.openCreate('applications')}><Plus size={15} />{copy.createApplication}</Button>
</section>

{#if loading}
  <div class="grid grid-cols-[repeat(auto-fill,minmax(240px,288px))] gap-3.5 max-[600px]:grid-cols-1" aria-label={copy.loading}>
    {#each [1, 2, 3] as item (item)}<span class="h-[246px] animate-pulse rounded-xl border border-border bg-gradient-to-br from-card via-muted to-card"></span>{/each}
  </div>
{:else if error}
  <div class="flex items-center gap-2.5 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-[11px] text-[11px] text-destructive" role="alert">{error}<Button class="ms-auto" variant="outline" size="sm" onclick={load}>{copy.tryAgain}</Button></div>
{:else if applications.length === 0}
  <div class="flex min-h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card p-[30px] text-center">
    <span class="grid size-[42px] place-items-center rounded-lg border border-border bg-background text-muted-foreground"><Box size={21} /></span>
    <h2 class="mt-3.5 mb-1 text-[13px] font-semibold">{copy.noApplications}</h2>
    <p class="mb-4 text-[11px] text-muted-foreground">{copy.createFirstApplication}</p>
    <Button onclick={() => dashboard.openCreate('applications')}><Plus size={15} />{copy.createApplication}</Button>
  </div>
{:else}
  <div class="grid grid-cols-[repeat(auto-fill,minmax(240px,288px))] gap-3.5 max-[600px]:grid-cols-1">
    {#each applications as application (display(application.id))}
      <a
        class="flex min-h-[190px] min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card"
        href={`/applications/${encodeURIComponent(display(application.id))}`}
      >
        <div class="flex min-h-[148px] flex-1 flex-col p-4">
          <div class="flex items-center gap-2.5">
            <span class="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-background text-muted-foreground"><Box size={17} /></span>
            <code class="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground">{display(application.stable_key) || display(application.slug)}</code>
            <ArrowUpRight size={16} class="text-muted-foreground" />
          </div>
          <div class="mt-auto pt-8">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="m-0 min-w-0 truncate text-[15px] font-semibold">{display(application.name)}</h2>
              <Badge variant={application.status === 'active' ? 'default' : 'secondary'}>{display(application.status) ? translateStatus(display(application.status), dashboard.state.locale.current) : copy.active}</Badge>
            </div>
          </div>
        </div>
        <div class="flex min-h-10 items-center border-t border-border px-4 text-[11px] text-muted-foreground">{formatUpdatedAt(application.updated_at)}</div>
      </a>
    {/each}
  </div>
{/if}
