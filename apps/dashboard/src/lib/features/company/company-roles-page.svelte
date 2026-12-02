<script lang="ts">
  import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
  import { Pencil, Plus, RefreshCw, Shield, Trash2, X } from '@lucide/svelte';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
  } from '@mulverse/ui/components/ui/select';
  import {
    Sheet,
    SheetContent,
    SheetFooter,
    SheetHeader,
    SheetTitle,
  } from '@mulverse/ui/components/ui/sheet';
  import type { Role } from '@mulverse/sdk';
  import { getContext } from 'svelte';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import ResourceDeleteDialog from '#lib/features/resources/resource-delete-dialog.svelte';
  import { m } from '#lib/paraglide/messages.js';
  import {
    companyRolesDataQueryOptions,
    createCompanyRoleMutationOptions,
    deleteCompanyRoleMutationOptions,
    updateCompanyRoleMutationOptions,
  } from '#lib/queries.js';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const queryClient = useQueryClient();
  const rolesQuery = createQuery(() => companyRolesDataQueryOptions());
  const createRoleMutation = createMutation(() => createCompanyRoleMutationOptions(queryClient));
  const updateRoleMutation = createMutation(() => updateCompanyRoleMutationOptions(queryClient));
  const deleteRoleMutation = createMutation(() => deleteCompanyRoleMutationOptions(queryClient));

  const roles = $derived(rolesQuery.data?.roles ?? []);
  const departments = $derived(rolesQuery.data?.departments ?? []);
  const permissions = $derived(rolesQuery.data?.permissions ?? []);
  const departmentsById = $derived(new Map(departments.map((d) => [d.id, d.name])));
  const filteredRoles = $derived(
    roles.filter((role) => {
      const q = dashboard.state.searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        role.name.toLowerCase().includes(q)
        || role.slug.toLowerCase().includes(q)
        || (role.description ?? '').toLowerCase().includes(q)
      );
    }),
  );

  let sheetOpen = $state(false);
  let sheetMode = $state<'create' | 'edit'>('create');
  let editingRole = $state<Role | null>(null);
  let departmentId = $state('');
  let name = $state('');
  let slug = $state('');
  let description = $state('');
  let selectedPermissionIds = $state<string[]>([]);
  let formError = $state('');

  let deleteOpen = $state(false);
  let deleteTarget = $state<{ id: string; name: string } | null>(null);
  let deleteError = $state('');

  const departmentItems = $derived(departments.map((d) => ({ value: d.id, label: d.name })));
  const selectedDepartmentLabel = $derived(
    departmentItems.find((item) => item.value === departmentId)?.label ?? m.dashboard_department(),
  );

  function openCreate(): void {
    sheetMode = 'create';
    editingRole = null;
    departmentId = departments[0]?.id ?? '';
    name = '';
    slug = '';
    description = '';
    selectedPermissionIds = [];
    formError = '';
    sheetOpen = true;
  }

  function openEdit(role: Role): void {
    sheetMode = 'edit';
    editingRole = role;
    departmentId = role.department_id ?? '';
    name = role.name;
    slug = role.slug;
    description = role.description ?? '';
    selectedPermissionIds = [];
    formError = '';
    sheetOpen = true;
  }

  function togglePermission(id: string): void {
    selectedPermissionIds = selectedPermissionIds.includes(id)
      ? selectedPermissionIds.filter((item) => item !== id)
      : [...selectedPermissionIds, id];
  }

  async function saveRole(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    formError = '';
    try {
      if (sheetMode === 'edit' && editingRole) {
        await updateRoleMutation.mutateAsync({
          id: editingRole.id,
          input: {
            name: name.trim(),
            slug: slug.trim().toLowerCase(),
            description: description.trim() || null,
          },
        });
        dashboard.notify(m.dashboard_company_role_updated(), 'success');
      } else {
        if (!departmentId) {
          formError = m.dashboard_department();
          return;
        }
        await createRoleMutation.mutateAsync({
          department_id: departmentId,
          name: name.trim(),
          slug: slug.trim().toLowerCase(),
          description: description.trim() || null,
          permission_ids: selectedPermissionIds.length > 0 ? selectedPermissionIds : null,
        });
        dashboard.notify(m.dashboard_company_role_created(), 'success');
      }
      sheetOpen = false;
    } catch (reason) {
      formError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
    }
  }

  async function confirmDelete(): Promise<void> {
    if (!deleteTarget) return;
    deleteError = '';
    try {
      await deleteRoleMutation.mutateAsync(deleteTarget.id);
      dashboard.notify(m.dashboard_company_role_deleted(), 'success');
      deleteOpen = false;
      deleteTarget = null;
    } catch (reason) {
      deleteError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
    }
  }
</script>

<svelte:head>
  <title>{m.dashboard_company_roles()} · Mulverse</title>
  <meta name="description" content={m.dashboard_company_roles_intro()} />
</svelte:head>

<section class="mb-6 flex flex-wrap items-center justify-between gap-4">
  <h1 class="m-0 text-xl font-semibold tracking-tight">
    {m.dashboard_company_roles()}
  </h1>
  <div class="flex items-center gap-2">
    <Button variant="outline" size="sm" onclick={() => rolesQuery.refetch()} loading={rolesQuery.isFetching}>
      <RefreshCw size={14} />
      {m.dashboard_refresh()}
    </Button>
    <Button size="sm" onclick={openCreate} disabled={departments.length === 0}>
      <Plus size={14} />
      {m.dashboard_create_company_role()}
    </Button>
  </div>
</section>

{#if rolesQuery.isPending}
  <div class="grid grid-cols-3 gap-3.5 max-[960px]:grid-cols-2 max-[600px]:grid-cols-1">
    {#each [1, 2, 3] as item (item)}
      <span class="h-[130px] animate-pulse rounded-lg border border-border bg-card"></span>
    {/each}
  </div>
{:else if filteredRoles.length === 0}
  <Card class="flex min-h-[240px] flex-col items-center justify-center gap-2 border-dashed bg-card p-8 text-center">
    <span class="grid size-10 place-items-center rounded-lg border border-border bg-background text-muted-foreground">
      <Shield size={20} />
    </span>
    <CardTitle class="text-sm font-semibold">{m.dashboard_no_matching_records()}</CardTitle>
    <p class="m-0 text-xs text-muted-foreground">{m.dashboard_company_roles_intro()}</p>
    <Button class="mt-2" size="sm" onclick={openCreate} disabled={departments.length === 0}>
      <Plus size={14} />
      {m.dashboard_create_company_role()}
    </Button>
  </Card>
{:else}
  <div class="grid grid-cols-3 gap-3.5 max-[960px]:grid-cols-2 max-[600px]:grid-cols-1">
    {#each filteredRoles as role (role.id)}
      <Card class="gap-0 rounded-lg border-border bg-card">
        <CardContent class="flex h-full flex-col justify-between p-4">
          <div>
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <strong class="truncate text-sm font-semibold text-foreground">{role.name}</strong>
                  <Badge variant={role.is_system ? 'secondary' : 'outline'}>
                    {role.slug}
                  </Badge>
                </div>
                {#if role.department_id}
                  <p class="mt-1 mb-0 text-[11px] text-muted-foreground">
                    {departmentsById.get(role.department_id) ?? role.department_id}
                  </p>
                {/if}
              </div>
              {#if !role.is_system}
                <div class="flex shrink-0 items-center gap-1">
                  <Button variant="ghost" size="icon-xs" aria-label={m.dashboard_edit_company_role()} onclick={() => openEdit(role)}>
                    <Pencil size={13} />
                  </Button>
                  <Button variant="ghost" size="icon-xs" aria-label={m.dashboard_delete()} onclick={() => {
                    deleteTarget = { id: role.id, name: role.name };
                    deleteError = '';
                    deleteOpen = true;
                  }}>
                    <Trash2 size={13} class="text-destructive" />
                  </Button>
                </div>
              {/if}
            </div>
            {#if role.description}
              <p class="mt-2.5 mb-0 text-xs text-muted-foreground">{role.description}</p>
            {/if}
          </div>
        </CardContent>
      </Card>
    {/each}
  </div>
{/if}

<Sheet bind:open={sheetOpen}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">
        {sheetMode === 'edit' ? m.dashboard_edit_company_role() : m.dashboard_create_company_role()}
      </SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_cancel()} onclick={() => sheetOpen = false}>
        <X size={15} />
      </Button>
    </SheetHeader>
    <form class="flex min-h-0 flex-1 flex-col" onsubmit={saveRole}>
      <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
        {#if sheetMode === 'create'}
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
        {#if sheetMode === 'create' && permissions.length > 0}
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
        <Button type="button" variant="outline" size="sm" onclick={() => sheetOpen = false}>
          {m.dashboard_cancel()}
        </Button>
        <Button
          type="submit"
          size="sm"
          loading={createRoleMutation.isPending || updateRoleMutation.isPending}
        >
          {m.dashboard_save_changes()}
        </Button>
      </SheetFooter>
    </form>
  </SheetContent>
</Sheet>

<ResourceDeleteDialog
  bind:open={deleteOpen}
  title={m.dashboard_delete_company_role_title()}
  description={deleteTarget ? m.dashboard_delete_related_description({ name: deleteTarget.name }) : ''}
  confirmLabel={m.dashboard_delete()}
  pending={deleteRoleMutation.isPending}
  error={deleteError}
  onConfirm={confirmDelete}
  onClose={() => {
    deleteOpen = false;
    deleteTarget = null;
  }}
/>
