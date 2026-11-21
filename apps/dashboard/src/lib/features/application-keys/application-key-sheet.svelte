<script lang="ts">
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import { m } from '#lib/paraglide/messages.js';
  import type { ApplicationKeyFormValues } from '#lib/schemas.js';
  import ApplicationKeyForm from '#lib/features/application-keys/application-key-form.svelte';

  type Option = { value: string; label: string };
  type PlanOption = Option & { edition_id: string };
  type Props = {
    open?: boolean;
    applicationId: string;
    mode: 'create' | 'edit';
    customers: Option[];
    editions: Option[];
    plans: PlanOption[];
    loadingOptions: boolean;
    optionsError: boolean;
    initialValues?: Partial<ApplicationKeyFormValues>;
    onSubmit: (values: ApplicationKeyFormValues) => Promise<void>;
    onClose: () => void;
  };

  let {
    open = $bindable(false),
    applicationId,
    mode,
    customers,
    editions,
    plans,
    loadingOptions,
    optionsError,
    initialValues,
    onSubmit,
    onClose,
  }: Props = $props();
</script>

<Sheet bind:open>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{mode === 'create' ? m.dashboard_create_key() : m.dashboard_edit_key()}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_close_dialog()} onclick={onClose}><X size={15} /></Button>
    </SheetHeader>
    {#if open}
      <ApplicationKeyForm
        {applicationId}
        {mode}
        {customers}
        {editions}
        {plans}
        {loadingOptions}
        {optionsError}
        {initialValues}
        {onSubmit}
        onCancel={onClose}
      />
    {/if}
  </SheetContent>
</Sheet>
