<script lang="ts">
import { createForm } from "@tanstack/svelte-form";
import { Button } from "@mulverse/ui/components/ui/button";
import { Input } from "@mulverse/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@mulverse/ui/components/ui/select";
import { SheetFooter } from "@mulverse/ui/components/ui/sheet";
import { m } from "#lib/paraglide/messages.js";
import {
  updateCustomerSchema,
  type UpdateCustomerFormValues,
} from "#lib/schemas.js";
import FormField from "#lib/shared/components/form-field.svelte";
import { getFieldError } from "#lib/shared/form-errors.js";

type Props = {
  customer: {
    id: string;
    name: string;
    slug: string;
    status: string;
    custom_domain?: string | null;
  };
  onSubmit: (id: string, values: UpdateCustomerFormValues) => Promise<void>;
  onCancel: () => void;
};

let { customer, onSubmit, onCancel }: Props = $props();
let submitError = $state("");

const statusOptions = [
  { value: "active", label: m.dashboard_active() },
  { value: "suspended", label: m.dashboard_suspended() },
  { value: "terminated", label: m.dashboard_terminated() },
];

const form = createForm(() => ({
  defaultValues: {
    name: customer.name,
    slug: customer.slug,
    status: (["active", "suspended", "terminated"].includes(customer.status)
      ? customer.status
      : "active") as UpdateCustomerFormValues["status"],
    custom_domain: customer.custom_domain ?? "",
  },
  validators: { onSubmit: updateCustomerSchema },
  onSubmit: async ({ value }) => {
    submitError = "";
    try {
      await onSubmit(customer.id, value);
      onCancel();
    } catch (reason) {
      submitError =
        reason instanceof Error ? reason.message : m.dashboard_action_failed();
    }
  },
}));

function submit(event: SubmitEvent): void {
  event.preventDefault();
  event.stopPropagation();
  void form.handleSubmit();
}
</script>

<form id="edit-customer-form" class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
  <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
    {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
    <form.Field name="name">
      {#snippet children(field)}
        <FormField label={m.dashboard_name()} id="customer-edit-name" error={getFieldError(field.state.meta.errors)}>
          <Input id="customer-edit-name" required minlength={2} value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="slug">
      {#snippet children(field)}
        <FormField label={m.dashboard_slug()} id="customer-edit-slug" error={getFieldError(field.state.meta.errors)}>
          <Input id="customer-edit-slug" required minlength={2} pattern="[a-z0-9-]+" value={field.state.value} oninput={(event) => field.handleChange(event.currentTarget.value)} onblur={field.handleBlur} />
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="status">
      {#snippet children(field)}
        <FormField label={m.dashboard_column_status()} id="customer-edit-status" error={getFieldError(field.state.meta.errors)}>
          <Select type="single" value={field.state.value} items={statusOptions} onValueChange={(value) => field.handleChange((value ?? 'active') as UpdateCustomerFormValues['status'])}>
            <SelectTrigger id="customer-edit-status" class="w-full"><span>{statusOptions.find((item) => item.value === field.state.value)?.label ?? m.dashboard_active()}</span></SelectTrigger>
            <SelectContent>{#each statusOptions as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}</SelectContent>
          </Select>
        </FormField>
      {/snippet}
    </form.Field>
    <form.Field name="custom_domain">
      {#snippet children(field)}
        <FormField label="Custom Domain (Optional)" id="customer-edit-domain" error={getFieldError(field.state.meta.errors)}>
          <Input
            id="customer-edit-domain"
            placeholder="school.example.com"
            value={field.state.value}
            oninput={(event) => field.handleChange(event.currentTarget.value)}
            onblur={field.handleBlur}
          />
        </FormField>
      {/snippet}
    </form.Field>
  </div>
  <SheetFooter class="shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-popover px-4 py-3">
    <Button type="button" variant="outline" onclick={onCancel}>{m.dashboard_cancel()}</Button>
    <Button type="submit" form="edit-customer-form" loading={form.state.isSubmitting} loadingLabel={m.dashboard_saving_changes()}>{m.dashboard_save()}</Button>
  </SheetFooter>
</form>
