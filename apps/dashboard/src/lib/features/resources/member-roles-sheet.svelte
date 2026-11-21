<script lang="ts">
  import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
  import { X } from '@lucide/svelte';
  import type { Role } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import { m } from '#lib/paraglide/messages.js';
  import {
    assignMemberRoleMutationOptions,
    membershipRolesQueryOptions,
    removeMemberRoleMutationOptions,
  } from '#lib/queries.js';
  import MemberRoleAssignmentForm from '#lib/features/resources/member-role-assignment-form.svelte';

  type Member = {
    id: string;
    displayName: string;
  };
  type Props = {
    open?: boolean;
    customerId: string;
    member: Member;
    roles: Role[];
    onClose: () => void;
  };

  let { open = $bindable(false), customerId, member, roles, onClose }: Props = $props();
  const queryClient = useQueryClient();
  const memberRolesQuery = createQuery(() =>
    membershipRolesQueryOptions(customerId, member.id),
  );
  const assignMutation = createMutation(() =>
    assignMemberRoleMutationOptions(queryClient, customerId),
  );
  const removeMutation = createMutation(() =>
    removeMemberRoleMutationOptions(queryClient, customerId),
  );
  const assignedRoles = $derived(memberRolesQuery.data ?? []);
  const loading = $derived(assignMutation.isPending || removeMutation.isPending);

  async function assign(roleId: string): Promise<void> {
    await assignMutation.mutateAsync({ membershipId: member.id, roleId });
  }

  async function remove(roleId: string): Promise<void> {
    await removeMutation.mutateAsync({ membershipId: member.id, roleId });
  }
</script>

<Sheet bind:open>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 overflow-y-auto p-0" showCloseButton={false}>
    <SheetHeader class="sticky top-0 z-10 shrink-0 flex-row items-center justify-between border-b border-border bg-popover px-4 py-3">
      <div>
        <SheetTitle class="text-base font-semibold">{m.dashboard_manage_member_roles()}</SheetTitle>
        <p class="mb-0 mt-1 text-[11px] text-muted-foreground">{member.displayName}</p>
      </div>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_close_dialog()} onclick={onClose}><X size={15} /></Button>
    </SheetHeader>
    <div class="p-4">
      {#if memberRolesQuery.isPending}
        <div class="h-20 animate-pulse rounded-md bg-muted" aria-busy="true"></div>
      {:else if memberRolesQuery.error}
        <p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">
          {memberRolesQuery.error instanceof Error ? memberRolesQuery.error.message : m.dashboard_member_roles_load_failed()}
        </p>
      {:else}
        <MemberRoleAssignmentForm
          {roles}
          {assignedRoles}
          pending={loading}
          onAssign={assign}
          onRemove={remove}
        />
      {/if}
    </div>
  </SheetContent>
</Sheet>
