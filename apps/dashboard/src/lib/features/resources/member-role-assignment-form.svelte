<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { X } from '@lucide/svelte';
  import type { Role } from '@mulverse/sdk';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import { assignMemberRoleSchema, type AssignMemberRoleFormValues } from '#lib/schemas.js';

  type Props = {
    roles: Role[];
    assignedRoles: Role[];
    pending: boolean;
    onAssign: (roleId: string) => Promise<void>;
    onRemove: (roleId: string) => Promise<void>;
  };

  let { roles, assignedRoles, pending, onAssign, onRemove }: Props = $props();
  let submitError = $state('');
  const form = createForm(() => ({
    defaultValues: { role_id: '' },
    validators: { onSubmit: assignMemberRoleSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onAssign(assignMemberRoleSchema.parse(value).role_id);
        form.reset();
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : m.dashboard_member_role_update_failed();
      }
    },
  }));

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    event.stopPropagation();
    void form.handleSubmit();
  }

  async function removeRole(roleId: string): Promise<void> {
    submitError = '';
    try {
      await onRemove(roleId);
    } catch (reason) {
      submitError = reason instanceof Error ? reason.message : m.dashboard_member_role_update_failed();
    }
  }
</script>

<section class="grid gap-3">
  <h3 class="m-0 text-xs font-semibold">{m.dashboard_member_roles()}</h3>
  {#if assignedRoles.length}
    <div class="flex flex-wrap gap-2">
      {#each assignedRoles as role (role.id)}
        <Badge variant="secondary" class="gap-1.5">
          {role.name}
          <button type="button" class="rounded-full hover:text-destructive" aria-label={m.dashboard_remove_member_role({ name: role.name })} disabled={pending} onclick={() => void removeRole(role.id)}><X size={12} /></button>
        </Badge>
      {/each}
    </div>
  {:else}
    <p class="m-0 text-[11px] text-muted-foreground">{m.dashboard_member_roles_empty()}</p>
  {/if}
  <form class="grid gap-3 rounded-md border border-border p-3" onsubmit={submit}>
    {#if submitError}<p class="m-0 text-[11px] text-destructive" role="alert">{submitError}</p>{/if}
    <form.Field name="role_id">
      {#snippet children(field)}
        <FormField label={m.dashboard_member_role()} id="member-role-select" error={getFieldError(field.state.meta.errors)}>
          <Select type="single" value={field.state.value} items={roles.map((role) => ({ value: role.id, label: role.name }))} onValueChange={(value) => field.handleChange(value ?? '')}>
            <SelectTrigger id="member-role-select" class="w-full"><span>{roles.find((role) => role.id === field.state.value)?.name ?? m.dashboard_select_role()}</span></SelectTrigger>
            <SelectContent>
              {#each roles.filter((role) => !assignedRoles.some((assigned) => assigned.id === role.id)) as role (role.id)}
                <SelectItem value={role.id} label={role.name}>{role.name}</SelectItem>
              {/each}
            </SelectContent>
          </Select>
        </FormField>
      {/snippet}
    </form.Field>
    <Button type="submit" variant="outline" disabled={pending || roles.length === assignedRoles.length} loading={pending}>{m.dashboard_assign_role()}</Button>
  </form>
</section>
