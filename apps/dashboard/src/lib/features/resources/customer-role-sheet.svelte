<script lang="ts">
  import { X } from '@lucide/svelte';
  import type { Permission } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import { m } from '#lib/paraglide/messages.js';
  import type { CreateCustomerRoleFormValues } from '#lib/schemas.js';
  import type { Role } from '@mulverse/sdk';
  import CustomerRoleForm from '#lib/features/resources/customer-role-form.svelte';

  type Props = {
    open?: boolean;
    mode?: 'create' | 'edit';
    role?: Role;
    permissions: Permission[];
    onSubmit: (values: CreateCustomerRoleFormValues) => Promise<void>;
    onClose: () => void;
  };

  let { open = $bindable(false), mode = 'create', role, permissions, onSubmit, onClose }: Props = $props();
</script>

<Sheet bind:open>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{mode === 'edit' ? m.dashboard_edit_role() : m.dashboard_create_role()}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_close_dialog()} onclick={onClose}><X size={15} /></Button>
    </SheetHeader>
    {#if open}
      <CustomerRoleForm
        {mode}
        permissions={mode === 'edit' ? [] : permissions}
        initialValues={role ? { name: role.name, slug: role.slug, description: role.description ?? '' } : undefined}
        {onSubmit}
        onCancel={onClose}
      />
    {/if}
  </SheetContent>
</Sheet>
