<script lang="ts">
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import { m } from '#lib/paraglide/messages.js';
  import TrialCustomerForm from '#lib/features/resources/trial-customer-form.svelte';
  import TrialStatusForm from '#lib/features/resources/trial-status-form.svelte';

  type Option = { value: string; label: string };
  type Props = {
    open?: boolean;
    status: string;
    customerId: string;
    customers: Option[];
    customersLoading: boolean;
    customersError: string;
    onUpdateStatus: (status: 'active' | 'revoked') => Promise<void>;
    onUpdateCustomer: (customerId: string) => Promise<void>;
    onClose: () => void;
  };

  let {
    open = $bindable(false),
    status,
    customerId,
    customers,
    customersLoading,
    customersError,
    onUpdateStatus,
    onUpdateCustomer,
    onClose,
  }: Props = $props();
</script>

<Sheet bind:open>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.dashboard_edit_trial()}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_close_dialog()} onclick={onClose}><X size={15} /></Button>
    </SheetHeader>
    {#if open}
      <div class="grid content-start gap-6 overflow-y-auto p-4 scrollbar-none">
        <TrialStatusForm {status} onSubmit={onUpdateStatus} />
        <div class="border-t border-border pt-5">
          {#if customersLoading}
            <div class="grid gap-2" aria-label={m.dashboard_loading_customers()} aria-busy="true">
              <div class="h-4 w-24 animate-pulse rounded bg-muted"></div>
              <div class="h-9 animate-pulse rounded-md border border-border bg-muted"></div>
            </div>
          {:else if customersError}
            <p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{customersError}</p>
          {:else}
            <TrialCustomerForm {customerId} {customers} onSubmit={onUpdateCustomer} />
          {/if}
        </div>
      </div>
    {/if}
  </SheetContent>
</Sheet>
