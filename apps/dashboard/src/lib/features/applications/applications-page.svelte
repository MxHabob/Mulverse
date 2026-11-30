<script lang="ts">
  import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
  import { Box, Plus } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardTitle } from '@mulverse/ui/components/ui/card';
  import { m } from '#lib/paraglide/messages.js';
  import { getContext } from 'svelte';
  import { applicationDashboardsQueryOptions } from '#lib/queries.js';
  import { deleteResourceMutationOptions, updateApplicationMutationOptions } from '#lib/queries.js';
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
  const applications = $derived(applicationsQuery.data ?? []);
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
