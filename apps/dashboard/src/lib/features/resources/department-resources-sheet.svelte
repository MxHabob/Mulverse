<script lang="ts">
  import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Label } from '@mulverse/ui/components/ui/label';
  import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
  } from '@mulverse/ui/components/ui/sheet';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import { m } from '#lib/paraglide/messages.js';
  import {
    companyDepartmentResourcesQueryOptions,
    updateCompanyDepartmentResourcesMutationOptions,
  } from '#lib/queries.js';

  type Props = {
    open: boolean;
    departmentId: string;
    departmentName: string;
    locale: DashboardLocale;
    onClose: () => void;
    onSaved: () => void;
  };

  let {
    open = $bindable(false),
    departmentId,
    departmentName,
    locale: _locale,
    onClose,
    onSaved,
  }: Props = $props();

  const queryClient = useQueryClient();
  const resourcesQuery = createQuery(() => companyDepartmentResourcesQueryOptions(departmentId));
  const updateMutation = createMutation(() =>
    updateCompanyDepartmentResourcesMutationOptions(queryClient),
  );

  let selectedAppIds = $state<string[]>([]);
  let selectedCustomerIds = $state<string[]>([]);
  let formError = $state('');

  $effect(() => {
    const data = resourcesQuery.data;
    if (data && open) {
      selectedAppIds = [...data.resources.application_ids];
      selectedCustomerIds = [...data.resources.customer_ids];
      formError = '';
    }
  });

  function toggleApp(id: string): void {
    selectedAppIds = selectedAppIds.includes(id)
      ? selectedAppIds.filter((item) => item !== id)
      : [...selectedAppIds, id];
  }

  function toggleCustomer(id: string): void {
    selectedCustomerIds = selectedCustomerIds.includes(id)
      ? selectedCustomerIds.filter((item) => item !== id)
      : [...selectedCustomerIds, id];
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    formError = '';
    try {
      await updateMutation.mutateAsync({
        id: departmentId,
        input: {
          application_ids: selectedAppIds,
          customer_ids: selectedCustomerIds,
        },
      });
      onSaved();
      onClose();
    } catch (reason) {
      formError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
    }
  }
</script>

<Sheet bind:open onOpenChange={(next) => !next && onClose()}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <div>
        <SheetTitle class="text-base font-semibold">{m.dashboard_department_resources_title()}</SheetTitle>
        <SheetDescription class="mt-0.5 text-xs text-muted-foreground">{departmentName}</SheetDescription>
      </div>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_cancel()} onclick={onClose}>
        <X size={15} />
      </Button>
    </SheetHeader>

    <form class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
      <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
        {#if resourcesQuery.isPending}
          <div class="h-32 animate-pulse rounded-md bg-muted"></div>
        {:else if resourcesQuery.data}
          <div class="flex flex-col gap-2">
            <Label>{m.dashboard_applications_title()}</Label>
            <div class="max-h-52 space-y-1.5 overflow-y-auto rounded-md border border-border p-3">
              {#each resourcesQuery.data.applications as app (app.id)}
                <label class="flex cursor-pointer items-center gap-2.5 text-xs">
                  <input
                    type="checkbox"
                    checked={selectedAppIds.includes(app.id)}
                    onchange={() => toggleApp(app.id)}
                  />
                  <span>{app.name}</span>
                </label>
              {/each}
            </div>
          </div>

          <div class="flex flex-col gap-2">
            <Label>{m.dashboard_customers()}</Label>
            <div class="max-h-64 space-y-1.5 overflow-y-auto rounded-md border border-border p-3">
              {#each resourcesQuery.data.customers as cust (cust.id)}
                <label class="flex cursor-pointer items-center gap-2.5 text-xs">
                  <input
                    type="checkbox"
                    checked={selectedCustomerIds.includes(cust.id)}
                    onchange={() => toggleCustomer(cust.id)}
                  />
                  <span>{cust.name}</span>
                </label>
              {/each}
            </div>
          </div>
        {/if}

        {#if formError}
          <p class="m-0 text-xs text-destructive" role="alert">{formError}</p>
        {/if}
      </div>

      <SheetFooter class="shrink-0 flex-row justify-end gap-2 border-t border-border px-4 py-3">
        <Button type="button" variant="outline" size="sm" onclick={onClose}>
          {m.dashboard_cancel()}
        </Button>
        <Button type="submit" size="sm" loading={updateMutation.isPending}>
          {m.dashboard_save_changes()}
        </Button>
      </SheetFooter>
    </form>
  </SheetContent>
</Sheet>
