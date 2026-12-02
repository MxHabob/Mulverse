<script lang="ts">
  import type { CreateCompanyRoleRequest, Department, Permission, Role, UpdateRoleRequest } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
  } from '@mulverse/ui/components/ui/select';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { m } from '#lib/paraglide/messages.js';

  type Props = {
    mode: 'create' | 'edit';
    initialRole?: Role | null;
    departments: Department[];
    permissions: Permission[];
    pending?: boolean;
    onCreate: (input: CreateCompanyRoleRequest) => Promise<void>;
    onUpdate: (id: string, input: UpdateRoleRequest) => Promise<void>;
    onCancel: () => void;
  };

  let {
    mode,
    initialRole = null,
    departments,
    permissions,
    pending = false,
    onCreate,
    onUpdate,
    onCancel,
  }: Props = $props();

  let departmentId = $state('');
  let name = $state('');
  let slug = $state('');
  let description = $state('');
  let selectedPermissionIds = $state<string[]>([]);
  let formError = $state('');

  $effect(() => {
    if (mode === 'edit' && initialRole) {
      departmentId = initialRole.department_id ?? '';
      name = initialRole.name;
      slug = initialRole.slug;
      description = initialRole.description ?? '';
      selectedPermissionIds = [];
    } else {
      departmentId = departments[0]?.id ?? '';
      name = '';
      slug = '';
      description = '';
      selectedPermissionIds = [];
    }
    formError = '';
  });

  const departmentItems = $derived(departments.map((d) => ({ value: d.id, label: d.name })));
  const selectedDepartmentLabel = $derived(
    departmentItems.find((item) => item.value === departmentId)?.label ?? m.dashboard_department(),
  );

  function togglePermission(id: string): void {
    selectedPermissionIds = selectedPermissionIds.includes(id)
      ? selectedPermissionIds.filter((item) => item !== id)
      : [...selectedPermissionIds, id];
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (pending) return;
    formError = '';
    try {
      if (mode === 'edit' && initialRole) {
        await onUpdate(initialRole.id, {
          name: name.trim(),
          slug: slug.trim().toLowerCase(),
          description: description.trim() || null,
        });
      } else {
        if (!departmentId) {
          formError = m.dashboard_department();
          return;
        }
        await onCreate({
          department_id: departmentId,
          name: name.trim(),
          slug: slug.trim().toLowerCase(),
          description: description.trim() || null,
          permission_ids: selectedPermissionIds.length > 0 ? selectedPermissionIds : null,
        });
      }
      onCancel();
    } catch (reason) {
      formError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
    }
  }
</script>

<form id="company-role-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if mode === 'create'}
      <div class="flex flex-col gap-1.5">
        <Label>{m.dashboard_department()}</Label>
        <Select type="single" bind:value={departmentId} items={departmentItems}>
          <SelectTrigger class="w-full">{selectedDepartmentLabel}</SelectTrigger>
          <SelectContent>
            {#each departments as dept (dept.id)}
              <SelectItem value={dept.id} label={dept.name}>{dept.name}</SelectItem>
            {/each}
          </SelectContent>
        </Select>
      </div>
    {/if}
    <div class="flex flex-col gap-1.5">
      <Label for="role-name">{m.dashboard_column_name()}</Label>
      <Input id="role-name" bind:value={name} required />
    </div>
    <div class="flex flex-col gap-1.5">
      <Label for="role-slug">{m.dashboard_role_slug()}</Label>
      <Input id="role-slug" bind:value={slug} required />
    </div>
    <div class="flex flex-col gap-1.5">
      <Label for="role-desc">{m.dashboard_column_description()}</Label>
      <Input id="role-desc" bind:value={description} />
    </div>
    {#if mode === 'create' && permissions.length > 0}
      <div class="flex flex-col gap-2">
        <Label>{m.dashboard_permissions()}</Label>
        <div class="max-h-56 space-y-1.5 overflow-y-auto rounded-md border border-border p-3">
          {#each permissions as perm (perm.id)}
            <label class="flex cursor-pointer items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={selectedPermissionIds.includes(perm.id)}
                onchange={() => togglePermission(perm.id)}
              />
              <span class="font-mono text-[11px]">{perm.resource}:{perm.action}</span>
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
    <Button type="button" variant="outline" size="sm" disabled={pending} onclick={onCancel}>
      {m.dashboard_cancel()}
    </Button>
    <Button type="submit" form="company-role-form" size="sm" loading={pending}>
      {m.dashboard_save_changes()}
    </Button>
  </SheetFooter>
</form>
