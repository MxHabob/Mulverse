<script lang="ts">
  import { createQuery } from '@tanstack/svelte-query';
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import { m } from '#lib/paraglide/messages.js';
  import type {
    ApplicationEdition,
    ApplicationPlan,
    EntitlementDefinition,
    LimitDefinition,
  } from '@mulverse/sdk';
  import {
    licenseActivationsQueryOptions,
    licenseDetailsQueryOptions,
  } from '#lib/queries.js';
  import type { UpdateLicenseFormValues } from '#lib/schemas.js';
  import LicenseEditForm from '#lib/features/resources/license-edit-form.svelte';

  type Props = {
    open?: boolean;
    licenseId: string;
    editions: ApplicationEdition[];
    plans: ApplicationPlan[];
    entitlements: EntitlementDefinition[];
    limits: LimitDefinition[];
    onSubmit: (values: UpdateLicenseFormValues) => Promise<void>;
    onSuspend: () => Promise<void>;
    onReactivate?: () => Promise<void>;
    onRevoke: (reason: string) => Promise<void>;
    onRenew: (validUntil: string) => Promise<void>;
    onDeactivateActivation?: (activationId: string) => Promise<void>;
    onClose: () => void;
  };

  let {
    open = $bindable(false),
    licenseId,
    editions,
    plans,
    entitlements,
    limits,
    onSubmit,
    onSuspend,
    onReactivate,
    onRevoke,
    onRenew,
    onDeactivateActivation,
    onClose,
  }: Props = $props();
  const detailsQuery = createQuery(() => licenseDetailsQueryOptions(licenseId));
  const activationsQuery = createQuery(() => licenseActivationsQueryOptions(licenseId));
  const error = $derived(
    detailsQuery.error instanceof Error
      ? detailsQuery.error.message
      : detailsQuery.isError ? m.dashboard_action_failed() : '',
  );
</script>

<Sheet bind:open>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.dashboard_edit_license()}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_close_dialog()} onclick={onClose}><X size={15} /></Button>
    </SheetHeader>
    {#if open}
      {#if detailsQuery.isPending}
        <div class="grid flex-1 content-start gap-4 p-4" aria-label={m.dashboard_loading_license_details()} aria-busy="true">
          {#each [1, 2, 3, 4] as item (item)}
            <div class="grid gap-2"><div class="h-4 w-24 animate-pulse rounded bg-muted"></div><div class="h-9 animate-pulse rounded-md border border-border bg-muted"></div></div>
          {/each}
        </div>
      {:else if error}
        <p class="m-4 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{error}</p>
      {:else if detailsQuery.data}
        <LicenseEditForm
          details={detailsQuery.data}
          activations={activationsQuery.data ?? []}
          activationsLoading={activationsQuery.isPending}
          activationsError={activationsQuery.error instanceof Error ? activationsQuery.error.message : ''}
          {editions}
          {plans}
          {entitlements}
          {limits}
          {onSubmit}
          {onSuspend}
          {onReactivate}
          {onRevoke}
          {onRenew}
          {onDeactivateActivation}
          onCancel={onClose}
        />
      {/if}
    {/if}
  </SheetContent>
</Sheet>
