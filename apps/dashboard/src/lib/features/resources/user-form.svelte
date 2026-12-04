<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import type { UpdateUserRequest, UserStatus } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { SheetFooter } from '@mulverse/ui/components/ui/sheet';
  import { untrack } from 'svelte';
  import { m } from '#lib/paraglide/messages.js';
  import { getFieldError } from '#lib/shared/form-errors.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import {
    createUserSchema,
    updateUserSchema,
    type CreateUserFormInput,
    type CreateUserFormValues,
  } from '#lib/schemas.js';

  type Props = {
    mode?: 'create' | 'edit';
    initialValues?: {
      email: string;
      first_name: string;
      last_name: string;
      phone_number: string;
      status: UserStatus;
      timezone: string;
      locale: string;
    };
    onSubmit?: (values: CreateUserFormValues) => Promise<void>;
    onUpdate?: (values: UpdateUserRequest) => Promise<void>;
    onCancel: () => void;
  };

  let { mode = 'create', initialValues, onSubmit, onUpdate, onCancel }: Props = $props();
  let submitError = $state('');

  let editEmail = $state(untrack(() => initialValues?.email ?? ''));
  let editFirstName = $state(untrack(() => initialValues?.first_name ?? ''));
  let editLastName = $state(untrack(() => initialValues?.last_name ?? ''));
  let editPhoneNumber = $state(untrack(() => initialValues?.phone_number ?? ''));
  let editPassword = $state('');
  let editStatus = $state<UserStatus>(untrack(() => initialValues?.status ?? 'active'));
  let editTimezone = $state(untrack(() => initialValues?.timezone || 'UTC'));
  let editLocale = $state(untrack(() => initialValues?.locale || 'en-US'));
  let editPending = $state(false);

  $effect(() => {
    if (mode === 'edit' && initialValues) {
      editEmail = initialValues.email;
      editFirstName = initialValues.first_name;
      editLastName = initialValues.last_name;
      editPhoneNumber = initialValues.phone_number;
      editPassword = '';
      editStatus = initialValues.status;
      editTimezone = initialValues.timezone || 'UTC';
      editLocale = initialValues.locale || 'en-US';
      submitError = '';
    }
  });

  const statusItems = $derived([
    { value: 'active', label: m.dashboard_active() },
    { value: 'invited', label: m.dashboard_invited() },
    { value: 'suspended', label: m.dashboard_suspended() },
    { value: 'deactivated', label: m.dashboard_deactivated() },
  ]);

  const defaultValues: CreateUserFormInput = {
    email: '',
    first_name: '',
    last_name: '',
    password: '',
    timezone: 'UTC',
    locale: 'en-US',
  };
  const form = createForm(() => ({
    defaultValues,
    validators: { onSubmit: createUserSchema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        await onSubmit?.(createUserSchema.parse(value));
        onCancel();
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
      }
    },
  }));

  function submitCreate(event: SubmitEvent): void {
    event.preventDefault();
    event.stopPropagation();
    void form.handleSubmit();
  }

  async function submitEdit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (editPending) return;
    submitError = '';
    const parsed = updateUserSchema.safeParse({
      email: editEmail,
      first_name: editFirstName,
      last_name: editLastName,
      phone_number: editPhoneNumber,
      password: editPassword,
      status: editStatus,
      timezone: editTimezone,
      locale: editLocale,
    });
    if (!parsed.success) {
      submitError = parsed.error.issues[0]?.message ?? m.dashboard_action_failed();
      return;
    }
    editPending = true;
    try {
      await onUpdate?.({
        email: parsed.data.email,
        first_name: parsed.data.first_name,
        last_name: parsed.data.last_name,
        phone_number: parsed.data.phone_number || null,
        password: parsed.data.password,
        status: parsed.data.status,
        timezone: parsed.data.timezone,
        locale: parsed.data.locale,
      });
      onCancel();
    } catch (reason) {
      submitError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
    } finally {
      editPending = false;
    }
  }
</script>

{#if mode === 'edit'}
  <form id="edit-user-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submitEdit}>
    <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
      {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
      <div class="flex flex-col gap-1.5">
        <Label for="edit-user-email">{m.dashboard_email_address()}</Label>
        <Input id="edit-user-email" type="email" required bind:value={editEmail} />
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <Label for="edit-user-first">{m.dashboard_first_name()}</Label>
          <Input id="edit-user-first" required bind:value={editFirstName} />
        </div>
        <div class="flex flex-col gap-1.5">
          <Label for="edit-user-last">{m.dashboard_last_name()}</Label>
          <Input id="edit-user-last" required bind:value={editLastName} />
        </div>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <Label for="edit-user-phone">{m.dashboard_phone_number()}</Label>
          <Input id="edit-user-phone" bind:value={editPhoneNumber} />
        </div>
        <div class="flex flex-col gap-1.5">
          <Label>{m.dashboard_column_status()}</Label>
          <Select type="single" bind:value={editStatus} items={statusItems}>
            <SelectTrigger class="w-full">
              {statusItems.find((item) => item.value === editStatus)?.label ?? editStatus}
            </SelectTrigger>
            <SelectContent>
              {#each statusItems as item (item.value)}
                <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
              {/each}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div class="flex flex-col gap-1.5">
        <Label for="edit-user-password">{m.dashboard_new_password()}</Label>
        <Input id="edit-user-password" type="password" autocomplete="new-password" minlength={8} bind:value={editPassword} placeholder={m.dashboard_new_password_placeholder()} />
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <Label for="edit-user-timezone">{m.dashboard_timezone()}</Label>
          <Input id="edit-user-timezone" bind:value={editTimezone} />
        </div>
        <div class="flex flex-col gap-1.5">
          <Label for="edit-user-locale">{m.dashboard_locale()}</Label>
          <Input id="edit-user-locale" bind:value={editLocale} />
        </div>
      </div>
    </div>
    <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
      <Button type="button" variant="outline" size="sm" disabled={editPending} onclick={onCancel}>{m.dashboard_cancel()}</Button>
      <Button type="submit" form="edit-user-form" size="sm" loading={editPending}>{m.dashboard_save_changes()}</Button>
    </SheetFooter>
  </form>
{:else}
  <form id="create-user-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submitCreate}>
    <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
      {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
      <form.Field name="email">
        {#snippet children(field)}
          <FormField label={m.dashboard_email_address()} id="user-email" error={getFieldError(field.state.meta.errors)}>
            <Input id="user-email" type="email" required autofocus autocomplete="email" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
          </FormField>
        {/snippet}
      </form.Field>
      <div class="grid gap-4 sm:grid-cols-2">
        <form.Field name="first_name">
          {#snippet children(field)}
            <FormField label={m.dashboard_first_name()} id="user-first-name" error={getFieldError(field.state.meta.errors)}>
              <Input id="user-first-name" required autocomplete="given-name" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
            </FormField>
          {/snippet}
        </form.Field>
        <form.Field name="last_name">
          {#snippet children(field)}
            <FormField label={m.dashboard_last_name()} id="user-last-name" error={getFieldError(field.state.meta.errors)}>
              <Input id="user-last-name" required autocomplete="family-name" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
            </FormField>
          {/snippet}
        </form.Field>
      </div>
      <form.Field name="password">
        {#snippet children(field)}
          <FormField label={m.dashboard_password()} id="user-password" description={m.dashboard_optional()} error={getFieldError(field.state.meta.errors)}>
            <Input id="user-password" type="password" autocomplete="new-password" minlength={8} value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} placeholder={m.dashboard_password_placeholder()} />
          </FormField>
        {/snippet}
      </form.Field>
      <div class="grid gap-4 sm:grid-cols-2">
        <form.Field name="timezone">
          {#snippet children(field)}
            <FormField label={m.dashboard_timezone()} id="user-timezone">
              <Input id="user-timezone" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
            </FormField>
          {/snippet}
        </form.Field>
        <form.Field name="locale">
          {#snippet children(field)}
            <FormField label={m.dashboard_locale()} id="user-locale">
              <Input id="user-locale" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
            </FormField>
          {/snippet}
        </form.Field>
      </div>
    </div>
    <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
      <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
      <Button type="submit" form="create-user-form" loading={form.state.isSubmitting} loadingLabel={m.dashboard_creating_user()}>{m.dashboard_create_user()}</Button>
    </SheetFooter>
  </form>
{/if}