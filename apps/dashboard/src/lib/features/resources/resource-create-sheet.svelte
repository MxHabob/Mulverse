<script lang="ts">
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import { m } from '#lib/paraglide/messages.js';
  import type {
    CreateDepartmentFormValues,
    CreateEntitlementFormValues,
    CreateEmployeeFormValues,
    CreateLicenseFormValues,
    CreateLimitFormValues,
    CreatePlanFormValues,
    CreateReleaseFormValues,
    CreateUserFormValues,
  } from '#lib/schemas.js';
  import type { ApplicationPlan } from '@mulverse/sdk';
  import type { ResourceCreateOptions } from '#lib/queries.js';
  import DepartmentForm from '#lib/features/resources/department-form.svelte';
  import EmployeeForm from '#lib/features/resources/employee-form.svelte';
  import LicenseForm from '#lib/features/resources/license-form.svelte';
  import PlanForm from '#lib/features/resources/plan-form.svelte';
  import ReleaseForm from '#lib/features/resources/release-form.svelte';
  import UserForm from '#lib/features/resources/user-form.svelte';
  import ChannelCreateSheet from '#lib/features/resources/channel-create-sheet.svelte';
  import EntitlementDefinitionForm from '#lib/features/resources/entitlement-definition-form.svelte';
  import LimitDefinitionForm from '#lib/features/resources/limit-definition-form.svelte';

  export type CreatableResource = 'departments' | 'employees' | 'users' | 'plans' | 'entitlements' | 'limits' | 'licenses' | 'releases';
  export type ResourceCreateSubmission =
    | { resource: 'departments'; values: CreateDepartmentFormValues }
    | { resource: 'employees'; values: CreateEmployeeFormValues }
    | { resource: 'users'; values: CreateUserFormValues }
    | { resource: 'plans'; values: CreatePlanFormValues }
    | { resource: 'entitlements'; values: CreateEntitlementFormValues }
    | { resource: 'limits'; values: CreateLimitFormValues }
    | { resource: 'licenses'; values: CreateLicenseFormValues }
    | { resource: 'releases'; values: CreateReleaseFormValues };

  type Props = {
    open?: boolean;
    resource: CreatableResource;
    applicationId: string;
    options: ResourceCreateOptions;
    loadingOptions: boolean;
    optionsError: string;
    planMode?: 'create' | 'edit';
    plan?: ApplicationPlan;
    onSubmit: (submission: ResourceCreateSubmission) => Promise<void>;
    onClose: () => void;
  };

  let {
    open = $bindable(false),
    resource,
    applicationId,
    options,
    loadingOptions,
    optionsError,
    planMode = 'create',
    plan,
    onSubmit,
    onClose,
  }: Props = $props();
  const title = $derived.by(() => {
    switch (resource) {
      case 'departments': return m.dashboard_create_department();
      case 'employees': return m.dashboard_create_employee();
      case 'users': return m.dashboard_create_user();
      case 'plans': return planMode === 'edit' ? m.dashboard_plan_edit() : m.dashboard_plan_create();
      case 'entitlements': return m.dashboard_create_entitlement();
      case 'limits': return m.dashboard_create_limit();
      case 'licenses': return m.dashboard_create_license();
      case 'releases': return m.dashboard_create_release();
    }
  });
  const optionResource = $derived(['employees', 'plans', 'licenses', 'releases'].includes(resource));
  let channelSheetOpen = $state(false);
</script>

<Sheet bind:open>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{title}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_close_dialog()} onclick={onClose}><X size={15} /></Button>
    </SheetHeader>
    {#if open}
      {#if optionResource && loadingOptions}
        <div class="grid flex-1 content-start gap-4 p-4" aria-label={m.dashboard_loading_applications()} aria-busy="true">
          {#each [1, 2, 3, 4] as item (item)}
            <div class="grid gap-2"><div class="h-4 w-24 animate-pulse rounded bg-muted"></div><div class="h-9 animate-pulse rounded-md border border-border bg-muted"></div></div>
          {/each}
        </div>
      {:else if optionResource && optionsError}
        <div class="m-4 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{optionsError}</div>
      {:else if resource === 'departments'}
        <DepartmentForm onSubmit={(values) => onSubmit({ resource, values })} onCancel={onClose} />
      {:else if resource === 'employees'}
        <EmployeeForm
          departments={options.departments.map((item) => ({ value: item.id, label: item.name }))}
          users={options.users.map((item) => ({
            value: item.id,
            label: `${[item.first_name, item.last_name].filter(Boolean).join(' ') || item.email} (${item.email})`,
            email: item.email,
          }))}
          onSubmit={(values) => onSubmit({ resource, values })}
          onCancel={onClose}
        />
      {:else if resource === 'users'}
        <UserForm onSubmit={(values) => onSubmit({ resource, values })} onCancel={onClose} />
      {:else if resource === 'plans'}
        <PlanForm
          mode={planMode}
          editions={options.editions.map((item) => ({ value: item.id, label: item.name }))}
          entitlements={options.entitlements}
          limits={options.limits}
          initialValues={plan ? {
            edition_id: plan.edition_id,
            name: plan.name,
            stable_key: plan.stable_key,
            description: plan.description ?? '',
            display_order: plan.display_order,
            entitlements: plan.entitlements.map((item) => ({
              entitlement_definition_id: item.entitlement_definition_id,
              granted: item.granted,
              value: item.value ?? undefined,
            })),
            limits: plan.limits.map((item) => ({
              limit_definition_id: item.limit_definition_id,
              max_value: item.max_value ?? null,
            })),
          } : undefined}
          onSubmit={(values) => onSubmit({ resource, values })}
          onCancel={onClose}
        />
      {:else if resource === 'entitlements'}
        <EntitlementDefinitionForm onSubmit={(values) => onSubmit({ resource, values })} onCancel={onClose} />
      {:else if resource === 'limits'}
        <LimitDefinitionForm onSubmit={(values) => onSubmit({ resource, values })} onCancel={onClose} />
      {:else if resource === 'licenses'}
        <LicenseForm
          {applicationId}
          customers={options.customers.map((item) => ({ value: item.id, label: item.name }))}
          keys={options.keys.map((item) => ({
            value: item.id,
            label: item.key_prefix,
            status: item.status,
            issued_to_customer_id: item.issued_to_customer_id,
            expires_at: item.expires_at,
            edition_id: item.edition_id,
            plan_id: item.plan_id,
          }))}
          editions={options.editions.map((item) => ({ value: item.id, label: item.name }))}
          plans={options.plans.map((item) => ({
            value: item.id,
            label: item.name,
            edition_id: item.edition_id,
            status: item.status,
            entitlements: item.entitlements,
            limits: item.limits,
          }))}
          entitlements={options.entitlements}
          limits={options.limits}
          onSubmit={(values) => onSubmit({ resource, values })}
          onCancel={onClose}
        />
      {:else}
        <ReleaseForm
          channels={options.channels.map((item) => ({ value: item.id, label: item.name }))}
          onCreateChannel={() => channelSheetOpen = true}
          onSubmit={(values) => onSubmit({ resource, values })}
          onCancel={onClose}
        />
      {/if}
    {/if}
  </SheetContent>
</Sheet>

{#if resource === 'releases'}
  <ChannelCreateSheet bind:open={channelSheetOpen} {applicationId} onClose={() => channelSheetOpen = false} />
{/if}
