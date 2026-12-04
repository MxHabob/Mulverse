<script lang="ts">
  import { goto } from '$app/navigation';
  import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
  import { ArrowRight, Box, Layers, Plus } from '@lucide/svelte';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardTitle } from '@mulverse/ui/components/ui/card';
  import { m } from '#lib/paraglide/messages.js';
  import { getContext } from 'svelte';
  import { applicationDashboardsQueryOptions } from '#lib/queries.js';
  import { deleteResourceMutationOptions, updateApplicationMutationOptions } from '#lib/queries.js';
  import { commerceOverviewQueryOptions } from '#lib/commerce-queries.js';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import ApplicationCard from '#lib/features/applications/application-card.svelte';
  import type { Application } from '@mulverse/sdk';
  import type { UpdateApplicationFormValues } from '#lib/schemas.js';
  import ApplicationEditSheet from '#lib/features/applications/application-edit-sheet.svelte';
  import ResourceDeleteDialog from '#lib/features/resources/resource-delete-dialog.svelte';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const queryClient = useQueryClient();
  const updateApplicationMutation = createMutation(() => updateApplicationMutationOptions(queryClient));
  const deleteApplicationMutation = createMutation(() =>
    deleteResourceMutationOptions(queryClient, 'applications', ''),
  );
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
      customers: m.dashboard_customers(),
      plans: m.dashboard_plans(),
      licenses: m.dashboard_licenses(),
    };
  });
  const applicationsQuery = createQuery(() => applicationDashboardsQueryOptions());
  const commerceOverviewQuery = createQuery(() => commerceOverviewQueryOptions());
  const applications = $derived(applicationsQuery.data ?? []);
  const commerceOverview = $derived(commerceOverviewQuery.data);
  const locale = $derived(dashboard.state.locale.current);
  const loading = $derived(applicationsQuery.isPending);
  const error = $derived(
    applicationsQuery.error instanceof Error
      ? applicationsQuery.error.message
      : applicationsQuery.isError ? copy.couldNotLoad : '',
  );
  const cardLabels = $derived({
    active: copy.active,
    updated: copy.updated,
    customers: copy.customers,
    plans: copy.plans,
    licenses: copy.licenses,
  });
  let editTarget = $state<Application | null>(null);
  let editSheetOpen = $state(false);
  let deleteTarget = $state<Application | null>(null);
  let deleteDialogOpen = $state(false);
  let deleteError = $state('');

  async function load(): Promise<void> {
    await applicationsQuery.refetch();
  }

  function editApplication(application: Application): void {
    editTarget = application;
    editSheetOpen = true;
  }

  function confirmDeleteApplication(application: Application): void {
    deleteTarget = application;
    deleteError = '';
    deleteDialogOpen = true;
  }

  async function saveApplication(values: UpdateApplicationFormValues): Promise<void> {
    if (!editTarget) throw new Error(m.dashboard_edit_application_selected());
    await updateApplicationMutation.mutateAsync({ id: editTarget.id, input: values });
    dashboard.notify(m.dashboard_application_updated(), 'success');
    editSheetOpen = false;
    editTarget = null;
  }

  async function deleteApplication(): Promise<void> {
    if (!deleteTarget) return;
    deleteError = '';
    try {
      await deleteApplicationMutation.mutateAsync(deleteTarget.id);
      dashboard.notify(m.dashboard_application_deleted(), 'success');
      deleteDialogOpen = false;
      deleteTarget = null;
      await load();
    } catch (reason) {
      deleteError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
    }
  }
</script>

<svelte:head>
  <title>{copy.title} · Mulverse</title>
  <meta name="description" content={copy.intro} />
</svelte:head>

<section class="mb-6 flex items-center justify-between gap-4 max-[811px]:mb-5 max-[811px]:flex-wrap">
  <div class="grid gap-1">
    <h1 class="m-0 text-2xl font-semibold leading-tight tracking-[-0.035em] rtl:tracking-normal">{copy.title}</h1>
    <p class="m-0 text-xs text-muted-foreground">
      {locale === 'ar'
        ? 'إدارة تطبيقات البرمجيات المرخّصة (مثل Orbis): الإصدارات، الخطط، مفاتيح الترخيص، التفعيلات، والتحديثات.'
        : 'Manages Mulverse licensed software platforms (e.g., Orbis): editions, plans, license keys, device activations, trials, and releases.'}
    </p>
  </div>
  <Button onclick={() => dashboard.openCreate('applications')}><Plus size={15} />{copy.createApplication}</Button>
</section>

<!-- Architectural Distinction Banner: Licensed Software Applications vs Storefront Commerce Catalog -->
<Card class="mb-6 border-border/70 bg-muted/20">
  <CardContent class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
    <div class="flex min-w-0 items-start gap-2.5">
      <span class="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-background text-primary">
        <Layers size={15} />
      </span>
      <div class="grid min-w-0 gap-0.5">
        <div class="flex flex-wrap items-center gap-2">
          <strong class="font-semibold text-foreground">
            {locale === 'ar'
              ? 'منتجات المتجر الرقمي وعروض الموردين تُدار في وحدة التجارة (Commerce Console)'
              : 'Mulverse Storefront Products & Supplier Offers live in Commerce Console'}
          </strong>
          {#if commerceOverview}
            <Badge variant="outline" class="font-mono text-[10.5px]">
              {locale === 'ar'
                ? `${commerceOverview.total_products} منتج متجر · ${commerceOverview.total_offers} عرض مورد`
                : `${commerceOverview.total_products} Store Products · ${commerceOverview.total_offers} Supplier Offers`}
            </Badge>
          {/if}
        </div>
        <p class="m-0 text-muted-foreground">
          {locale === 'ar'
            ? 'هذه الصفحة مخصصة لأنظمة وبرامج مولفرس المرخّصة (مثل Orbis). لإدارة كتالوج المتجر (ChatGPT، Spotify، Canva وغيرها) وباقاتها والموردين والتسعير والنشر، انتقل إلى كتالوج مولفرس.'
            : 'This Applications module is intentionally dedicated to licensed software platforms (like Orbis). To manage consumer storefront brands (ChatGPT, Spotify, Canva, etc.), packages, suppliers, pricing, and storefront publishing, open Mulverse Catalog.'}
        </p>
      </div>
    </div>
    <Button size="sm" variant="outline" onclick={() => void goto('/commerce/catalog')}>
      <span>{locale === 'ar' ? 'فتح كتالوج المتجر' : 'Open Mulverse Catalog'}</span>
      <ArrowRight size={13} class="rtl:rotate-180" />
    </Button>
  </CardContent>
</Card>

{#if loading}
  <div class="grid grid-cols-[repeat(auto-fill,minmax(240px,288px))] gap-3.5 max-[600px]:grid-cols-1" aria-label={copy.loading}>
    {#each [1, 2, 3] as item (item)}<span class="h-[246px] animate-pulse rounded-xl border border-border bg-gradient-to-br from-card via-muted to-card"></span>{/each}
  </div>
{:else if error}
  <div class="flex items-center gap-2.5 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-[11px] text-[11px] text-destructive" role="alert">{error}<Button class="ms-auto" variant="outline" size="sm" onclick={load}>{copy.tryAgain}</Button></div>
{:else if applications.length === 0}
  <Card class="flex min-h-[260px] items-center justify-center gap-0 border-dashed bg-card p-[30px] text-center">
    <span class="grid size-[42px] place-items-center rounded-lg border border-border bg-background text-muted-foreground"><Box size={21} /></span>
    <CardTitle class="mt-3.5 mb-1 text-[13px] font-semibold">{copy.noApplications}</CardTitle>
    <p class="mb-4 text-[11px] text-muted-foreground">{copy.createFirstApplication}</p>
    <Button onclick={() => dashboard.openCreate('applications')}><Plus size={15} />{copy.createApplication}</Button>
  </Card>
{:else}
  <div class="grid grid-cols-[repeat(auto-fill,minmax(240px,288px))] gap-3.5 max-[600px]:grid-cols-1">
    {#each applications as summary (summary.application.id)}
      <ApplicationCard
        {summary}
        locale={dashboard.state.locale.current}
        labels={cardLabels}
        onEdit={editApplication}
        onDelete={confirmDeleteApplication}
      />
    {/each}
  </div>
{/if}

{#if editTarget}
  <ApplicationEditSheet
    bind:open={editSheetOpen}
    initialValues={{
      name: editTarget.name,
      description: editTarget.description ?? '',
      application_type: editTarget.application_type,
      status: editTarget.status,
    }}
    onSubmit={saveApplication}
    onClose={() => {
      editSheetOpen = false;
      editTarget = null;
    }}
  />
{/if}

<ResourceDeleteDialog
  bind:open={deleteDialogOpen}
  title={m.dashboard_delete_application_title()}
  description={deleteTarget ? m.dashboard_delete_application_description({ name: deleteTarget.name }) : ''}
  confirmLabel={m.dashboard_delete_application()}
  pending={deleteApplicationMutation.isPending}
  error={deleteError}
  onConfirm={() => void deleteApplication()}
  onClose={() => {
    deleteDialogOpen = false;
    deleteError = '';
  }}
/>
