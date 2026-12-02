<script lang="ts">
  import { X } from '@lucide/svelte';
  import type { CreateCompanyRoleRequest, Department, Permission, Role, UpdateRoleRequest } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
  } from '@mulverse/ui/components/ui/sheet';
  import CompanyRoleForm from '#lib/features/company/company-role-form.svelte';
  import { m } from '#lib/paraglide/messages.js';

  type Props = {
    open?: boolean;
    mode: 'create' | 'edit';
    initialRole?: Role | null;
    departments: Department[];
    permissions: Permission[];
    pending?: boolean;
    onCreate: (input: CreateCompanyRoleRequest) => Promise<void>;
    onUpdate: (id: string, input: UpdateRoleRequest) => Promise<void>;
    onClose: () => void;
  };

  let {
    open = $bindable(false),
    mode,
    initialRole = null,
    departments,
    permissions,
    pending = false,
    onCreate,
    onUpdate,
    onClose,
  }: Props = $props();
</script>

<Sheet bind:open onOpenChange={(next) => !next && onClose()}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">
        {mode === 'edit' ? m.dashboard_edit_company_role() : m.dashboard_create_company_role()}
      </SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_cancel()} onclick={onClose}>
        <X size={15} />
      </Button>
    </SheetHeader>
    {#if open}
      <CompanyRoleForm
        {mode}
        {initialRole}
        {departments}
        {permissions}
        {pending}
        {onCreate}
        {onUpdate}
        onCancel={onClose}
      />
    {/if}
  </SheetContent>
</Sheet>
