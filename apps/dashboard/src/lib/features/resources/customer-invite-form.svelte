<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import { inviteMemberSchema, type InviteMemberFormValues } from '#lib/schemas.js';

  type Option = { value: string; label: string };
  type Props = {
    roles: Option[];
    invitedBy: string;
    onSubmit: (values: InviteMemberFormValues) => Promise<void>;
    onCancel: () => void;
  };

  let { roles, invitedBy, onSubmit, onCancel }: Props = $props();
  let submitError = $state('');
  const form = createForm(() => ({
    defaultValues: {
      email: '',
      role_id: '',
      invited_by: invitedBy,
    },
    validators: { onSubmit: inviteMemberSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit(inviteMemberSchema.parse({ ...value, invited_by: invitedBy }));
        onCancel();
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : m.dashboard_customer_invite_failed();
      }
    },
  }));

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    event.stopPropagation();
    void form.handleSubmit();
  }
</script>

<form id="customer-invite-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <form.Field name="email">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_email()} id="customer-invite-email" error={getFieldError(field.state.meta.errors)}>
          <Input id="customer-invite-email" type="email" required autofocus value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="role_id">
      {#snippet children(field)}
        <FormField label={m.dashboard_member_role()} id="customer-invite-role" error={getFieldError(field.state.meta.errors)}>
          <Select type="single" value={field.state.value} items={roles} onValueChange={(value) => field.handleChange(value ?? '')}>
            <SelectTrigger id="customer-invite-role" class="w-full"><span>{roles.find((role) => role.value === field.state.value)?.label ?? m.dashboard_select_role()}</span></SelectTrigger>
            <SelectContent>
              {#each roles as role (role.value)}<SelectItem value={role.value} label={role.label}>{role.label}</SelectItem>{/each}
            </SelectContent>
          </Select>
        </FormField>
      {/snippet}
    </form.Field>
    {#if roles.length === 0}<p class="m-0 text-[11px] text-muted-foreground">{m.dashboard_customer_role_required()}</p>{/if}
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="customer-invite-form" disabled={!roles.length || !invitedBy} loading={form.state.isSubmitting}>{m.dashboard_send_invitation()}</Button>
  </SheetFooter>
</form>
