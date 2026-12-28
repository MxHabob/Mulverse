<script lang="ts">
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import {
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  X,
} from "@lucide/svelte";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Button } from "@mulverse/ui/components/ui/button";
import { Card, CardContent, CardTitle } from "@mulverse/ui/components/ui/card";
import { Input } from "@mulverse/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@mulverse/ui/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@mulverse/ui/components/ui/sheet";
import type {
  CreateCompanyRoleRequest,
  Role,
  UpdateRoleRequest,
} from "@mulverse/sdk";
import { getContext } from "svelte";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
} from "#lib/core/dashboard-context.js";
import CompanyRoleSheet from "#lib/features/company/company-role-sheet.svelte";
import ResourceDeleteDialog from "#lib/features/resources/resource-delete-dialog.svelte";
import { m } from "#lib/paraglide/messages.js";
import {
  companyRolesDataQueryOptions,
  createCompanyRoleMutationOptions,
  createPermissionMutationOptions,
  deleteCompanyRoleMutationOptions,
  deletePermissionMutationOptions,
  updateCompanyRoleMutationOptions,
} from "#lib/queries.js";

const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
const queryClient = useQueryClient();
const rolesQuery = createQuery(() => companyRolesDataQueryOptions());
const createRoleMutation = createMutation(() =>
  createCompanyRoleMutationOptions(queryClient),
);
const updateRoleMutation = createMutation(() =>
  updateCompanyRoleMutationOptions(queryClient),
);
const deleteRoleMutation = createMutation(() =>
  deleteCompanyRoleMutationOptions(queryClient),
);
const createPermissionMutation = createMutation(() =>
  createPermissionMutationOptions(queryClient),
);
const deletePermissionMutation = createMutation(() =>
  deletePermissionMutationOptions(queryClient),
);

const roles = $derived(rolesQuery.data?.roles ?? []);
const departments = $derived(rolesQuery.data?.departments ?? []);
const permissions = $derived(rolesQuery.data?.permissions ?? []);
const departmentsById = $derived(
  new Map(departments.map((d) => [d.id, d.name])),
);
const filteredRoles = $derived(
  roles.filter((role) => {
    const q = dashboard.state.searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      role.name.toLowerCase().includes(q) ||
      role.slug.toLowerCase().includes(q) ||
      (role.description ?? "").toLowerCase().includes(q)
    );
  }),
);

let sheetOpen = $state(false);
let sheetMode = $state<"create" | "edit">("create");
let editingRole = $state<Role | null>(null);

let deleteOpen = $state(false);
let deleteTarget = $state<{ id: string; name: string } | null>(null);
let deleteError = $state("");

let permFormOpen = $state(false);
let permResource = $state("");
let permAction = $state("");
let permScope = $state("platform");
let permDescription = $state("");

async function handleCreatePermission(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  if (!permResource.trim() || !permAction.trim()) return;
  try {
    await createPermissionMutation.mutateAsync({
      resource: permResource.trim(),
      action: permAction.trim(),
      scope: permScope,
      description: permDescription.trim() || null,
    });
    permResource = "";
    permAction = "";
    permDescription = "";
    permFormOpen = false;
    dashboard.notify("Permission created.", "success");
  } catch (reason) {
    dashboard.notify(
      reason instanceof Error ? reason.message : m.dashboard_action_failed(),
      "error",
    );
  }
}

async function handleDeletePermission(id: string): Promise<void> {
  try {
    await deletePermissionMutation.mutateAsync(id);
    dashboard.notify("Permission deleted.", "success");
  } catch (reason) {
    dashboard.notify(
      reason instanceof Error ? reason.message : m.dashboard_action_failed(),
      "error",
    );
  }
}

function openCreate(): void {
  sheetMode = "create";
  editingRole = null;
  sheetOpen = true;
}

function openEdit(role: Role): void {
  sheetMode = "edit";
  editingRole = role;
  sheetOpen = true;
}

async function handleCreateRole(
  input: CreateCompanyRoleRequest,
): Promise<void> {
  await createRoleMutation.mutateAsync(input);
  dashboard.notify(m.dashboard_company_role_created(), "success");
}

async function handleUpdateRole(
  id: string,
  input: UpdateRoleRequest,
): Promise<void> {
  await updateRoleMutation.mutateAsync({ id, input });
  dashboard.notify(m.dashboard_company_role_updated(), "success");
}

async function confirmDelete(): Promise<void> {
  if (!deleteTarget) return;
  deleteError = "";
  try {
    await deleteRoleMutation.mutateAsync(deleteTarget.id);
    dashboard.notify(m.dashboard_company_role_deleted(), "success");
    deleteOpen = false;
    deleteTarget = null;
  } catch (reason) {
    deleteError =
      reason instanceof Error ? reason.message : m.dashboard_action_failed();
  }
}
</script>

<svelte:head>
  <title>{m.dashboard_company_roles()} · Mulverse</title>
  <meta name="description" content={m.dashboard_company_roles_intro()} />
</svelte:head>

<section class="mb-5 flex flex-wrap items-center justify-end gap-2">
  <div class="flex items-center gap-2">
    <Button variant="outline" size="sm" onclick={() => rolesQuery.refetch()} loading={rolesQuery.isFetching}>
      {#if !rolesQuery.isFetching}<RefreshCw size={14} />{/if}
      {m.dashboard_refresh()}
    </Button>
    <Button variant="outline" size="sm" onclick={() => (permFormOpen = !permFormOpen)}>
      <KeyRound size={14} />
      {m.dashboard_create_permission()}
    </Button>
    <Button size="sm" onclick={openCreate} disabled={departments.length === 0}>
      <Plus size={14} />
      {m.dashboard_create_company_role()}
    </Button>
  </div>
</section>

{#if rolesQuery.isPending}
  <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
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
  <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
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
              <div class="flex shrink-0 items-center gap-1">
                <Button variant="ghost" size="icon-xs" aria-label={m.dashboard_edit_company_role()} onclick={() => openEdit(role)}>
                  <Pencil size={13} />
                </Button>
                {#if !role.is_system}
                  <Button variant="ghost" size="icon-xs" aria-label={m.dashboard_delete()} onclick={() => {
                    deleteTarget = { id: role.id, name: role.name };
                    deleteError = '';
                    deleteOpen = true;
                  }}>
                    <Trash2 size={13} class="text-destructive" />
                  </Button>
                {/if}
              </div>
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

<section class="mt-8 space-y-4">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <h2 class="text-base font-semibold tracking-tight">{m.dashboard_permissions_registry({ count: permissions.length })}</h2>
    <Button variant="outline" size="sm" onclick={() => (permFormOpen = !permFormOpen)}>
      <Plus size={14} />
      {m.dashboard_new_permission()}
    </Button>
  </div>

  <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
    {#each permissions as perm (perm.id)}
      <div class="flex items-start justify-between gap-2 rounded-lg border border-border bg-card p-3">
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="font-mono text-xs font-semibold text-foreground">
              {perm.resource}:{perm.action}
            </span>
            <Badge variant="outline" class="text-[10px]">{perm.scope}</Badge>
          </div>
          {#if perm.description}
            <p class="mt-1 mb-0 text-[11px] text-muted-foreground">{perm.description}</p>
          {/if}
        </div>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={m.dashboard_delete_permission()}
          onclick={() => handleDeletePermission(perm.id)}
        >
          <Trash2 size={13} class="text-destructive" />
        </Button>
      </div>
    {/each}
  </div>
</section>

<Sheet bind:open={permFormOpen}>
  <SheetContent side="end" class="flex max-w-md flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.dashboard_create_permission()}</SheetTitle>
      <Button variant="ghost" size="icon-sm" aria-label={m.dashboard_close_dialog()} onclick={() => (permFormOpen = false)}>
        <X size={16} />
      </Button>
    </SheetHeader>
    <form onsubmit={handleCreatePermission} class="flex min-h-0 flex-1 flex-col">
      <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
        <Input placeholder={m.dashboard_permission_resource_placeholder()} bind:value={permResource} required />
        <Input placeholder={m.dashboard_permission_action_placeholder()} bind:value={permAction} required />
        <Select
          type="single"
          items={[
            { value: "platform", label: m.dashboard_permission_scope_platform() },
            { value: "customer", label: m.dashboard_permission_scope_customer() },
          ]}
          bind:value={permScope}
        >
          <SelectTrigger class="h-9 w-full text-sm">
            {permScope === "customer"
              ? m.dashboard_permission_scope_customer()
              : m.dashboard_permission_scope_platform()}
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="platform" label={m.dashboard_permission_scope_platform()}>
              {m.dashboard_permission_scope_platform()}
            </SelectItem>
            <SelectItem value="customer" label={m.dashboard_permission_scope_customer()}>
              {m.dashboard_permission_scope_customer()}
            </SelectItem>
          </SelectContent>
        </Select>
        <Input placeholder={m.dashboard_permission_description_placeholder()} bind:value={permDescription} />
      </div>
      <div class="flex shrink-0 items-center justify-end gap-2 border-t border-border px-4 py-3">
        <Button type="button" variant="ghost" size="sm" onclick={() => (permFormOpen = false)}>
          {m.dashboard_cancel()}
        </Button>
        <Button type="submit" size="sm" loading={createPermissionMutation.isPending}>{m.dashboard_create_permission()}</Button>
      </div>
    </form>
  </SheetContent>
</Sheet>

<CompanyRoleSheet
  bind:open={sheetOpen}
  mode={sheetMode}
  initialRole={editingRole}
  {departments}
  {permissions}
  pending={createRoleMutation.isPending || updateRoleMutation.isPending}
  onCreate={handleCreateRole}
  onUpdate={handleUpdateRole}
  onClose={() => (sheetOpen = false)}
/>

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
