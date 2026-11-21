<script lang="ts">
  import { createMutation, useQueryClient } from '@tanstack/svelte-query';
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
  } from '@mulverse/ui/components/ui/sheet';
  import {
    createApplicationMutationOptions,
    createCustomerMutationOptions,
  } from '#lib/queries.js';
  import {
    createApplicationSchema,
    createCustomerSchema,
    type CreateEntityFormValues,
  } from '#lib/schemas.js';
  import { extractErrorMessage } from '#lib/api.js';
  import { m } from '#lib/paraglide/messages.js';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import CreateEntityForm from '#lib/features/entities/create-entity-form.svelte';

  type Kind = 'applications' | 'customers';
  type Props = {
    open: boolean;
    kind: Kind;
    locale: DashboardLocale;
    onClose?: () => void;
    onCreated?: (name: string) => void;
  };

  let { open = $bindable(), kind, locale, onClose = () => {}, onCreated = () => {} }: Props = $props();
  const queryClient = useQueryClient();
  const createApplicationMutation = createMutation(() =>
    createApplicationMutationOptions(queryClient),
  );
  const createCustomerMutation = createMutation(() =>
    createCustomerMutationOptions(queryClient),
  );
  const copy = $derived.by(() => {
    locale;
    return kind === 'applications' ? m.dashboard_new_application() : m.dashboard_new_customer();
  });

  async function createEntity(values: CreateEntityFormValues): Promise<void> {
    const name = values.name.trim();
    try {
      if (kind === 'applications') {
        const parsed = createApplicationSchema.safeParse({
          name,
          slug: values.slug.trim(),
          stable_key: values.stable_key.trim(),
          description: values.description.trim() || undefined,
          application_type: 'web_application',
        });
        if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? m.dashboard_create_application_error());
        await createApplicationMutation.mutateAsync({
          name: parsed.data.name,
          slug: parsed.data.slug,
          stable_key: parsed.data.stable_key,
          description: parsed.data.description,
        });
      } else {
        const parsed = createCustomerSchema.safeParse({ name, slug: values.slug.trim() });
        if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? m.dashboard_create_customer_error());
        await createCustomerMutation.mutateAsync(parsed.data);
      }
      onCreated(name);
    } catch (reason) {
      const fallback = kind === 'applications'
        ? m.dashboard_create_application_error()
        : m.dashboard_create_customer_error();
      throw new Error(extractErrorMessage(reason, fallback));
    }
  }
</script>

<Sheet bind:open>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{copy}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_cancel()} onclick={onClose}><X size={15} /></Button>
    </SheetHeader>
    {#if open}
      <CreateEntityForm {kind} onSubmit={createEntity} onCancel={onClose} />
    {/if}
  </SheetContent>
</Sheet>
