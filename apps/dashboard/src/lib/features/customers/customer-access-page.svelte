<script lang="ts">
  import { page } from '$app/state';
  import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
  import { Copy, Pencil, Plus, RefreshCw, Shield, Users, X } from '@lucide/svelte';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardTitle } from '@mulverse/ui/components/ui/card';
  import { auth } from '#lib/core/auth.js';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import { m } from '#lib/paraglide/messages.js';
  import { getContext } from 'svelte';
  import { get } from 'svelte/store';
  import {
    createCustomerRoleMutationOptions,
    customerAccessQueryOptions,
    deleteCustomerRoleMutationOptions,
    inviteCustomerMemberMutationOptions,
    revokeCustomerInvitationMutationOptions,
    updateCustomerRoleMutationOptions,
  } from '#lib/queries.js';
  import type { CreateRoleRequest, Role, UpdateRoleRequest } from '@mulverse/sdk';
  import type { CreateCustomerRoleFormValues, InviteMemberFormValues } from '#lib/schemas.js';
  import CustomerRoleSheet from '#lib/features/resources/customer-role-sheet.svelte';
  import CustomerInviteSheet from '#lib/features/resources/customer-invite-sheet.svelte';
  import MemberRolesSheet from '#lib/features/resources/member-roles-sheet.svelte';
  import ResourceDeleteDialog from '#lib/features/resources/resource-delete-dialog.svelte';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const queryClient = useQueryClient();
  const customerId = $derived(page.params.customerId ?? '');
  const customerAccessQuery = createQuery(() => customerAccessQueryOptions(customerId));
  const createRoleMutation = createMutation(() =>
    createCustomerRoleMutationOptions(queryClient, customerId),
  );
  const deleteRoleMutation = createMutation(() =>
    deleteCustomerRoleMutationOptions(queryClient, customerId),
  );
  const updateRoleMutation = createMutation(() =>
    updateCustomerRoleMutationOptions(queryClient, customerId),
  );
  const inviteMutation = createMutation(() =>
    inviteCustomerMemberMutationOptions(queryClient, customerId),
  );
  const revokeInvitationMutation = createMutation(() =>
    revokeCustomerInvitationMutationOptions(queryClient, customerId),
  );
  const data = $derived(customerAccessQuery.data);
  const currentUserId = $derived(get(auth).user?.id ?? '');
  const members = $derived(data?.members ?? []);
  const invitations = $derived(data?.invitations ?? []);
  const roles = $derived(data?.roles ?? []);
  const permissions = $derived(data?.permissions ?? []);
  const usersById = $derived(new Map((data?.users ?? []).map((user) => [user.id, user])));
  let createRoleOpen = $state(false);
  let roleSheetMode = $state<'create' | 'edit'>('create');
  let selectedRole = $state<Role | null>(null);
  let inviteOpen = $state(false);
  let selectedMember = $state<{ id: string; displayName: string } | null>(null);
  let memberRolesOpen = $state(false);
  let deleteRoleTarget = $state<{ id: string; name: string } | null>(null);
  let deleteRoleOpen = $state(false);
  let deleteRoleError = $state('');
  let invitation = $state<{ email: string; url: string; expiresAt: string } | null>(null);
  let revokeInvitationTarget = $state<{ id: string; email: string } | null>(null);
  let revokeInvitationOpen = $state(false);
  let revokeInvitationError = $state('');

  const roleOptions = $derived(roles.map((role) => ({ value: role.id, label: role.name })));
  const pageError = $derived(
    customerAccessQuery.error instanceof Error
      ? customerAccessQuery.error.message
      : customerAccessQuery.isError ? m.dashboard_customer_access_load_failed() : '',
  );

  async function saveRole(values: CreateCustomerRoleFormValues): Promise<void> {
    if (roleSheetMode === 'edit' && selectedRole) {
      const request: UpdateRoleRequest = {
        name: values.name.trim(),
        slug: values.slug.trim().toLowerCase(),
        description: values.description?.trim() || null,
      };
      await updateRoleMutation.mutateAsync({ id: selectedRole.id, input: request });
      dashboard.notify(m.dashboard_customer_role_updated(), 'success');
    } else {
      const request: CreateRoleRequest = {
        name: values.name.trim(),
        slug: values.slug.trim().toLowerCase(),
        description: values.description?.trim() || null,
        permission_ids: values.permission_ids,
      };
      await createRoleMutation.mutateAsync(request);
      dashboard.notify(m.dashboard_customer_role_created(), 'success');
    }
    closeRoleSheet();
  }

  function createRole(): void {
    selectedRole = null;
    roleSheetMode = 'create';
    createRoleOpen = true;
  }

  function editRole(role: Role): void {
    selectedRole = role;
    roleSheetMode = 'edit';
    createRoleOpen = true;
  }

  function closeRoleSheet(): void {
    createRoleOpen = false;
    selectedRole = null;
    roleSheetMode = 'create';
  }

  async function inviteMember(values: InviteMemberFormValues): Promise<void> {
    const response = await inviteMutation.mutateAsync({
      email: values.email.trim(),
      role_id: values.role_id,
      invited_by: currentUserId,
    });
    const inviteUrl = new URL('/accept-invitation', window.location.origin);
    inviteUrl.searchParams.set('token', response.raw_invite_token);
    inviteUrl.searchParams.set('email', values.email.trim());
    invitation = {
      email: response.invitation.email,
      url: inviteUrl.toString(),
      expiresAt: response.invitation.expires_at,
    };
    dashboard.notify(m.dashboard_invitation_created(), 'success');
  }

  async function copyInvitation(): Promise<void> {
    if (!invitation) return;
    try {
      await navigator.clipboard.writeText(invitation.url);
      dashboard.notify(m.dashboard_invitation_link_copied(), 'success');
    } catch (reason) {
      dashboard.notify(
        reason instanceof Error ? reason.message : m.dashboard_invitation_copy_failed(),
        'error',
      );
    }
  }

  function memberDisplayName(userId: string): string {
    const user = usersById.get(userId);
    if (!user) return userId;
    return [user.first_name, user.last_name].filter(Boolean).join(' ') || user.email;
  }

  function memberEmail(userId: string): string {
    return usersById.get(userId)?.email ?? userId;
  }

  function openMemberRoles(userId: string, membershipId: string): void {
    selectedMember = { id: membershipId, displayName: memberDisplayName(userId) };
    memberRolesOpen = true;
  }

  async function confirmDeleteRole(): Promise<void> {
    if (!deleteRoleTarget) return;
    deleteRoleError = '';
    try {
      await deleteRoleMutation.mutateAsync(deleteRoleTarget.id);
      dashboard.notify(m.dashboard_customer_role_deleted(), 'success');
      deleteRoleTarget = null;
      deleteRoleOpen = false;
    } catch (reason) {
      deleteRoleError = reason instanceof Error ? reason.message : m.dashboard_customer_role_delete_failed();
    }
  }

  async function confirmRevokeInvitation(): Promise<void> {
    if (!revokeInvitationTarget) return;
    revokeInvitationError = '';
    try {
      await revokeInvitationMutation.mutateAsync(revokeInvitationTarget.id);
      dashboard.notify(m.dashboard_invitation_revoked(), 'success');
      revokeInvitationTarget = null;
      revokeInvitationOpen = false;
    } catch (reason) {
      revokeInvitationError = reason instanceof Error ? reason.message : m.dashboard_invitation_revoke_failed();
    }
  }
</script>

<svelte:head>
  <title>{m.dashboard_customer_access()} · Mulverse</title>
</svelte:head>

<section class="mb-5 flex items-start justify-between gap-4 max-[600px]:flex-col">
  <div>
    <h1 class="m-0 text-[23px] font-semibold leading-[1.25] tracking-[-0.035em] rtl:tracking-normal">{m.dashboard_customer_access()}</h1>
    <p class="mb-0 mt-2 text-xs text-muted-foreground">{data?.customer.name ?? m.dashboard_loading_customer()}</p>
  </div>
  <div class="flex shrink-0 gap-2">
    <Button variant="outline" size="sm" loading={customerAccessQuery.isFetching} onclick={() => void customerAccessQuery.refetch()}><RefreshCw size={14} />{m.dashboard_refresh()}</Button>
    <Button variant="outline" size="sm" onclick={createRole}><Plus size={14} />{m.dashboard_create_role()}</Button>
    <Button size="sm" disabled={!roles.length || !currentUserId} onclick={() => inviteOpen = true}><Plus size={14} />{m.dashboard_invite_customer_member()}</Button>
  </div>
</section>

{#if customerAccessQuery.isPending}
  <div class="grid gap-3 md:grid-cols-2" aria-label={m.dashboard_loading_customer()} aria-busy="true">
    {#each [1, 2, 3, 4] as item (item)}<Card class="h-28 animate-pulse border-border bg-muted/40" />{/each}
  </div>
{:else if pageError}
  <div class="rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">
    {pageError}
    <Button class="ms-2" variant="ghost" size="sm" onclick={() => void customerAccessQuery.refetch()}>{m.dashboard_retry()}</Button>
  </div>
{:else if data}
  {#if invitation}
    <Card class="mb-5 gap-2 border-primary/30 bg-primary/5 p-4">
      <div class="flex items-start justify-between gap-3">
        <div>
          <CardTitle class="text-sm">{m.dashboard_invitation_created()}</CardTitle>
          <p class="mb-0 mt-1 text-xs text-muted-foreground">{m.dashboard_invitation_link_details({ email: invitation.email })}</p>
        </div>
        <Button variant="ghost" size="icon" aria-label={m.dashboard_close_dialog()} onclick={() => invitation = null}><X size={15} /></Button>
      </div>
      <p class="m-0 break-all rounded border border-border bg-background px-2.5 py-2 font-mono text-[10px]">{invitation.url}</p>
      <div class="flex items-center justify-between gap-3">
        <span class="text-[10px] text-muted-foreground">{m.dashboard_invitation_expires({ date: new Date(invitation.expiresAt).toLocaleDateString() })}</span>
        <Button variant="outline" size="sm" onclick={() => void copyInvitation()}><Copy size={13} />{m.dashboard_copy_invitation_link()}</Button>
      </div>
    </Card>
  {/if}

  <div class="grid gap-5">
    <section>
      <div class="mb-3 flex items-center justify-between">
        <h2 class="m-0 flex items-center gap-2 text-sm font-semibold"><Users size={15} />{m.dashboard_customer_members()}</h2>
        <Badge variant="secondary">{members.length}</Badge>
      </div>
      {#if members.length}
        <div class="grid gap-2">
          {#each members as member (member.id)}
            <Card class="gap-0 rounded-md border-border bg-card p-3">
              <CardContent class="flex items-center justify-between gap-3 p-0 max-[560px]:items-start">
                <div class="min-w-0">
                  <p class="m-0 truncate text-xs font-medium">{memberDisplayName(member.user_id)}</p>
                  <p class="mb-0 mt-1 truncate text-[10px] text-muted-foreground">{memberEmail(member.user_id)}</p>
                </div>
                <div class="flex shrink-0 items-center gap-2">
                  <Badge variant={member.status === 'active' ? 'default' : 'secondary'}>{member.status}</Badge>
                  <Button variant="outline" size="sm" onclick={() => openMemberRoles(member.user_id, member.id)}><Shield size={13} />{m.dashboard_manage_roles()}</Button>
                </div>
              </CardContent>
            </Card>
          {/each}
        </div>
      {:else}
        <Card class="flex min-h-32 items-center justify-center border-dashed p-5 text-center">
          <p class="m-0 text-xs text-muted-foreground">{m.dashboard_customer_members_empty()}</p>
        </Card>
      {/if}
    </section>

    <section>
      <div class="mb-3 flex items-center justify-between">
        <h2 class="m-0 text-sm font-semibold">{m.dashboard_customer_invitations()}</h2>
        <Badge variant="secondary">{invitations.length}</Badge>
      </div>
      {#if invitations.length}
        <div class="grid gap-2">
          {#each invitations as item (item.id)}
            <Card class="gap-0 rounded-md border-border bg-card p-3">
              <CardContent class="flex items-center justify-between gap-3 p-0 max-[560px]:items-start">
                <div class="min-w-0">
                  <p class="m-0 truncate text-xs font-medium">{item.email}</p>
                  <p class="mb-0 mt-1 text-[10px] text-muted-foreground">
                    {roles.find((role) => role.id === item.role_id)?.name ?? item.role_id}
                    · {m.dashboard_invitation_expires({ date: new Date(item.expires_at).toLocaleDateString() })}
                  </p>
                </div>
                <div class="flex shrink-0 items-center gap-2">
                  <Badge variant={item.status === 'pending' ? 'secondary' : 'outline'}>{item.status}</Badge>
                  {#if item.status === 'pending'}
                    <Button variant="ghost" size="sm" onclick={() => {
                      revokeInvitationTarget = { id: item.id, email: item.email };
                      revokeInvitationError = '';
                      revokeInvitationOpen = true;
                    }}>{m.dashboard_revoke_invitation()}</Button>
                  {/if}
                </div>
              </CardContent>
            </Card>
          {/each}
        </div>
      {:else}
        <Card class="flex min-h-24 items-center justify-center border-dashed p-5 text-center">
          <p class="m-0 text-xs text-muted-foreground">{m.dashboard_customer_invitations_empty()}</p>
        </Card>
      {/if}
    </section>

    <section>
      <div class="mb-3 flex items-center justify-between">
        <h2 class="m-0 flex items-center gap-2 text-sm font-semibold"><Shield size={15} />{m.dashboard_customer_roles()}</h2>
        <Badge variant="secondary">{roles.length}</Badge>
      </div>
      {#if roles.length}
        <div class="grid gap-2 md:grid-cols-2">
          {#each roles as role (role.id)}
            <Card class="gap-2 rounded-md border-border bg-card p-3">
              <CardContent class="flex items-start justify-between gap-3 p-0">
                <div class="min-w-0">
                  <p class="m-0 truncate text-xs font-medium">{role.name}</p>
                  <p class="mb-0 mt-1 font-mono text-[10px] text-muted-foreground">{role.slug}</p>
                  {#if role.description}<p class="mb-0 mt-2 text-[10px] text-muted-foreground">{role.description}</p>{/if}
                </div>
                <div class="flex shrink-0 items-center gap-1">
                  <Badge variant={role.is_system ? 'outline' : 'secondary'}>{role.is_system ? m.dashboard_system_role() : m.dashboard_customer_role()}</Badge>
                  {#if role.customer_id === customerId && !role.is_system}
                    <Button variant="ghost" size="icon" aria-label={m.dashboard_edit_role()} onclick={() => editRole(role)}><Pencil size={14} /></Button>
                    <Button variant="ghost" size="icon" aria-label={m.dashboard_delete_role({ name: role.name })} onclick={() => {
                      deleteRoleTarget = { id: role.id, name: role.name };
                      deleteRoleError = '';
                      deleteRoleOpen = true;
                    }}><X size={14} /></Button>
                  {/if}
                </div>
              </CardContent>
            </Card>
          {/each}
        </div>
      {:else}
        <Card class="flex min-h-32 items-center justify-center border-dashed p-5 text-center">
          <p class="m-0 text-xs text-muted-foreground">{m.dashboard_customer_roles_empty()}</p>
        </Card>
      {/if}
    </section>
  </div>
{/if}

<CustomerRoleSheet
  bind:open={createRoleOpen}
  mode={roleSheetMode}
  role={selectedRole ?? undefined}
  {permissions}
  onSubmit={saveRole}
  onClose={closeRoleSheet}
/>
<CustomerInviteSheet
  bind:open={inviteOpen}
  roles={roleOptions}
  invitedBy={currentUserId}
  onSubmit={inviteMember}
  onClose={() => inviteOpen = false}
/>
{#if selectedMember}
  <MemberRolesSheet
    bind:open={memberRolesOpen}
    {customerId}
    member={selectedMember}
    {roles}
    onClose={() => {
      memberRolesOpen = false;
      selectedMember = null;
    }}
  />
{/if}
<ResourceDeleteDialog
  bind:open={deleteRoleOpen}
  title={m.dashboard_delete_role_title()}
  description={deleteRoleTarget ? m.dashboard_delete_role_description({ name: deleteRoleTarget.name }) : ''}
  confirmLabel={m.dashboard_delete_role_confirm()}
  pending={deleteRoleMutation.isPending}
  error={deleteRoleError}
  onConfirm={() => void confirmDeleteRole()}
  onClose={() => {
    deleteRoleOpen = false;
    deleteRoleError = '';
  }}
/>
<ResourceDeleteDialog
  bind:open={revokeInvitationOpen}
  title={m.dashboard_revoke_invitation_title()}
  description={revokeInvitationTarget ? m.dashboard_revoke_invitation_description({ email: revokeInvitationTarget.email }) : ''}
  confirmLabel={m.dashboard_revoke_invitation()}
  pending={revokeInvitationMutation.isPending}
  error={revokeInvitationError}
  onConfirm={() => void confirmRevokeInvitation()}
  onClose={() => {
    revokeInvitationOpen = false;
    revokeInvitationError = '';
  }}
/>
