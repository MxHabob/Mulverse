<script lang="ts">
  import { onMount } from 'svelte';
  import { ArrowUpRight, Box, Plus } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { m } from '#lib/paraglide/messages.js';
  import { translateStatus } from '#lib/localization.js';
  import { getContext } from 'svelte';
  import { fetchResource, type DashboardRecord } from '#lib/dashboard-api.js';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/dashboard-context.js';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const copy = $derived.by(() => {
    dashboard.state.locale.current;
    return {
      title: m.dashboard_application_management(),
      workspace: m.dashboard_workspace(),
      intro: m.dashboard_applications_intro(),
      newApplication: m.dashboard_new_application(),
      createApplication: m.dashboard_create_application(),
      loading: m.dashboard_loading_applications(),
      noMatches: m.dashboard_no_matching_applications(),
      noApplications: m.dashboard_no_applications_yet(),
      tryAnotherSearch: m.dashboard_try_another_search(),
      createFirstApplication: m.dashboard_create_first_application(),
      manageAccess: m.dashboard_manage_access_plans(),
      tryAgain: m.dashboard_try_again(),
      couldNotLoad: m.dashboard_could_not_load_applications(),
      active: m.dashboard_active(),
    };
  });
  let applications = $state<DashboardRecord[]>([]);
  let loading = $state(true);
  let error = $state('');

  const query = $derived(dashboard.state.searchQuery.trim().toLowerCase());
  const visibleApplications = $derived(applications.filter((application) => {
    const searchable = [application.name, application.stable_key, application.slug, application.description]
      .map((value) => String(value ?? '').toLowerCase());
    return !query || searchable.some((value) => value.includes(query));
  }));

  function display(value: unknown): string {
    return typeof value === 'string' ? value : '';
  }

  async function load(): Promise<void> {
    loading = true;
    error = '';
    try {
      applications = await fetchResource('applications', '');
      dashboard.state.applications = applications;
    } catch (reason) {
      error = reason instanceof Error ? reason.message : copy.couldNotLoad;
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    void load();
  });

  $effect(() => {
    dashboard.state.dataVersion;
    if (!loading) void load();
  });
</script>

<svelte:head>
  <title>{copy.title} · Mulverse</title>
  <meta name="description" content={copy.intro} />
</svelte:head>

<section class="mb-[26px] flex items-end justify-between gap-5 max-[760px]:mb-5 max-[760px]:items-start">
  <div>
    <div class="mb-[7px] text-[9px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{copy.workspace}</div>
    <h1 class="m-0 text-[23px] font-semibold leading-[1.25] tracking-[-0.035em] max-[760px]:text-[21px] rtl:tracking-normal">{copy.title}</h1>
    <p class="mt-1.5 mb-0 text-xs text-muted-foreground">{copy.intro}</p>
  </div>
  <Button onclick={() => dashboard.openCreate('applications')}><Plus size={15} />{copy.newApplication}</Button>
</section>

{#if loading}
  <div class="grid gap-[9px]" aria-label={copy.loading}><span class="h-[50px] animate-pulse rounded-md border border-border bg-gradient-to-r from-card via-background to-card"></span><span class="h-[50px] animate-pulse rounded-md border border-border bg-gradient-to-r from-card via-background to-card"></span><span class="h-[50px] animate-pulse rounded-md border border-border bg-gradient-to-r from-card via-background to-card"></span></div>
{:else if error}
  <div class="flex items-center gap-2.5 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-[11px] text-[11px] text-destructive" role="alert">{error}<Button class="ms-auto" variant="outline" size="sm" onclick={load}>{copy.tryAgain}</Button></div>
{:else if visibleApplications.length === 0}
  <div class="flex min-h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card p-[30px] text-center">
    <span class="grid size-[42px] place-items-center rounded-lg border border-border bg-background text-muted-foreground"><Box size={21} /></span>
    <h2 class="mt-3.5 mb-1 text-[13px] font-semibold">{applications.length ? copy.noMatches : copy.noApplications}</h2>
    <p class="mb-4 text-[11px] text-muted-foreground">{applications.length ? copy.tryAnotherSearch : copy.createFirstApplication}</p>
    {#if !applications.length}<Button onclick={() => dashboard.openCreate('applications')}><Plus size={15} />{copy.createApplication}</Button>{/if}
  </div>
{:else}
  <div class="grid grid-cols-3 gap-[14px] max-[1100px]:grid-cols-2 max-[760px]:grid-cols-1 max-[760px]:gap-2.5">
    {#each visibleApplications as application (display(application.id))}
      <a
        class="group flex min-h-[181px] min-w-0 flex-col rounded-lg border border-border bg-card p-[17px] shadow-[var(--shadow-sm)] transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md max-[760px]:min-h-[162px]"
        href={`/applications/${encodeURIComponent(display(application.id))}`}
      >
        <div class="flex items-center justify-between">
          <span class="grid size-[34px] place-items-center rounded-lg border border-border bg-background text-[13px] font-semibold">{display(application.name).slice(0, 1).toUpperCase()}</span>
          <span class="text-muted-foreground transition-[color,transform] group-hover:translate-x-0.5 group-hover:text-primary rtl:group-hover:-translate-x-0.5"><ArrowUpRight size={16} /></span>
        </div>
        <h2 class="mt-[15px] mb-[5px] text-[13px] font-semibold">{display(application.name)}</h2>
        <p class="mb-0 mt-0 line-clamp-2 min-h-8 text-[11px] leading-[1.5] text-muted-foreground">{display(application.description) || copy.manageAccess}</p>
        <div class="mt-auto flex items-center justify-between gap-2 pt-3.5">
          <code class="truncate font-mono text-[10px] text-muted-foreground">{display(application.stable_key) || display(application.slug)}</code>
          <Badge variant={application.status === 'active' ? 'default' : 'secondary'}>{display(application.status) ? translateStatus(display(application.status), dashboard.state.locale.current) : copy.active}</Badge>
        </div>
      </a>
    {/each}
  </div>
{/if}
