<script lang="ts">
  import { createForm } from '@tanstack/svelte-form';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Select, SelectContent, SelectItem, SelectTrigger } from '@mulverse/ui/components/ui/select';
  import { m } from '#lib/paraglide/messages.js';
  import FormField from '#lib/shared/components/form-field.svelte';
  import { z } from 'zod';

  const schema = z.object({ customer_id: z.string() });
  type Option = { value: string; label: string };
  type Props = {
    customerId: string;
    customers: Option[];
    onSubmit: (customerId: string) => Promise<void>;
  };

  let { customerId, customers, onSubmit }: Props = $props();
  let submitError = $state('');
  const form = createForm(() => ({
    defaultValues: { customer_id: customerId || 'none' },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      submitError = '';
      try {
        const parsed = schema.parse(value);
        await onSubmit(parsed.customer_id === 'none' ? '' : parsed.customer_id);
      } catch (reason) {
        submitError = reason instanceof Error ? reason.message : m.dashboard_action_failed();
      }
    },
  }));
</script>

<form class="grid gap-3" onsubmit={(event) => {
  event.preventDefault();
  event.stopPropagation();
  void form.handleSubmit();
}}>
  <form.Field name="customer_id">
    {#snippet children(field)}
      <FormField label={m.dashboard_column_customer()} id="trial-customer">
        <Select type="single" value={field.state.value} items={[
          { value: 'none', label: m.dashboard_no_customer() },
          ...customers,
        ]} onValueChange={(value) => field.handleChange(value ?? 'none')}>
          <SelectTrigger id="trial-customer" class="w-full"><span>{customers.find((item) => item.value === field.state.value)?.label ?? m.dashboard_no_customer()}</span></SelectTrigger>
          <SelectContent>
            <SelectItem value="none" label={m.dashboard_no_customer()}>{m.dashboard_no_customer()}</SelectItem>
            {#each customers as item (item.value)}<SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>{/each}
          </SelectContent>
        </Select>
      </FormField>
    {/snippet}
  </form.Field>
  {#if submitError}<p class="m-0 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">{submitError}</p>{/if}
  <div class="flex justify-end"><Button type="submit" variant="outline" loading={form.state.isSubmitting} loadingLabel={m.dashboard_updating_customer()}>{m.dashboard_update_customer()}</Button></div>
</form>
