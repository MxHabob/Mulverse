<script lang="ts">
  import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Label } from '@mulverse/ui/components/ui/label';
  import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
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
    locale,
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
  <SheetContent side={locale === 'ar' ? 'left' : 'right'} class="w-full max-w-[440px] p-0">
    <SheetHeader class="flex flex-row items-start justify-between border-b border-border px-5 py-4">
      <div>
        <SheetTitle class="text-sm font-semibold">{m.dashboard_department_resources_title()}</SheetTitle>
        <SheetDescription class="mt-1 text-xs text-muted-foreground">{departmentName}</SheetDescription>
      </div>
      <SheetClose class="rounded-md p-1 text-muted-foreground hover:bg-muted">
        <X size={16} />
      </SheetClose>
    </SheetHeader>

    <form class="flex flex-col gap-4 p-5" onsubmit={submit}>
      {#if resourcesQuery.isPending}
        <div class="h-32 animate-pulse rounded-md bg-muted"></div>
      {:else if resourcesQuery.data}
        <div class="flex flex-col gap-2">
          <Label>{m.dashboard_applications_title()}</Label>
          <div class="max-h-44 space-y-1.5 overflow-y-auto rounded-md border border-border p-2.5">
            {#each resourcesQuery.data.applications as app (app.id)}
              <label class="flex cursor-pointer items-center gap-2 text-xs">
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
          <div class="max-h-44 space-y-1.5 overflow-y-auto rounded-md border border-border p-2.5">
            {#each resourcesQuery.data.customers as cust (cust.id)}
              <label class="flex cursor-pointer items-center gap-2 text-xs">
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

      <div class="mt-2 flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onclick={onClose}>
          {m.dashboard_cancel()}
        </Button>
        <Button type="submit" size="sm" loading={updateMutation.isPending}>
          {m.dashboard_save_changes()}
        </Button>
      </div>
    </form>
  </SheetContent>
</Sheet>
