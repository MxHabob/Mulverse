<script lang="ts">
  import { createMutation, useQueryClient } from '@tanstack/svelte-query';
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import { Textarea } from '@mulverse/ui/components/ui/textarea';
  import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
  } from '@mulverse/ui/components/ui/dialog';
  import {
    createApplicationMutationOptions,
    createCustomerMutationOptions,
  } from '#lib/queries.js';
  import { createApplicationSchema, createCustomerSchema } from '#lib/schemas.js';
  import { extractErrorMessage } from '#lib/api.js';
  import { m } from '#lib/paraglide/messages.js';
  import type { DashboardLocale } from '#lib/dashboard-context.js';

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
  let name = $state('');
  let slug = $state('');
  let stableKey = $state('');
  let description = $state('');
  let pending = $state(false);
  let error = $state('');
  const copy = $derived.by(() => {
    locale;
    return {

      title: kind === 'applications' ? m.dashboard_new_application() : m.dashboard_new_customer(),
      name: m.dashboard_name(),
      slug: m.dashboard_slug(),
      stableKey: m.dashboard_stable_key(),
      description: m.dashboard_column_description(),
      optional: m.dashboard_optional(),
      note: m.dashboard_application_type_note(),
      descriptionPlaceholder: m.dashboard_application_description_placeholder(),
      cancel: m.dashboard_cancel(),
      creating: m.dashboard_creating(),
      create: kind === 'applications' ? m.dashboard_create_application() : m.dashboard_create_customer(),
      createError: kind === 'applications' ? m.dashboard_create_application_error() : m.dashboard_create_customer_error(),
      close: m.dashboard_close_dialog(),
    };
  });

  $effect(() => {
    if (!open) {
      name = '';
      slug = '';
      stableKey = '';
      description = '';
      error = '';
    }
  });

  function updateName(value: string): void {
    name = value;
    const normalized = value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    slug = normalized;
    stableKey = normalized.replace(/-/g, '_').toUpperCase();
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    pending = true;
    error = '';
    try {
      if (kind === 'applications') {
        const parsed = createApplicationSchema.safeParse({
          name: name.trim(),
          slug: slug.trim(),
          stable_key: stableKey.trim(),
          description: description.trim() || undefined,
          application_type: 'web_application',
        });
        if (!parsed.success) {
          error = parsed.error.issues[0]?.message ?? copy.createError;
          return;
        }
        await createApplicationMutation.mutateAsync({
          name: parsed.data.name,
          slug: parsed.data.slug,
          stable_key: parsed.data.stable_key,
          description: parsed.data.description,
        });
      } else {
        const parsed = createCustomerSchema.safeParse({ name: name.trim(), slug: slug.trim() });
        if (!parsed.success) {
          error = parsed.error.issues[0]?.message ?? copy.createError;
          return;
        }
        await createCustomerMutation.mutateAsync(parsed.data);
      }
      onCreated(name.trim());
      onClose();
    } catch (reason) {
      error = extractErrorMessage(reason, copy.createError);
    } finally {
      pending = false;
    }
  }
</script>

<Dialog bind:open>
  <DialogContent
    class="max-h-[min(90vh,680px)] max-w-[440px] gap-0 overflow-y-auto p-5"
    showCloseButton={false}
  >
    <DialogHeader class="mb-[18px] flex-row items-start justify-between">
      <DialogTitle class="text-base font-semibold tracking-[-0.02em] rtl:tracking-normal">{copy.title}</DialogTitle>
      <Button variant="ghost" size="icon" aria-label={copy.close} onclick={onClose}><X size={17} /></Button>
    </DialogHeader>
    {#if error}<div class="mb-3 rounded-md border border-destructive/25 bg-destructive/5 px-2.5 py-[9px] text-[11px] leading-[1.45] text-destructive" role="alert">{error}</div>{/if}
    <form class="grid gap-2" onsubmit={submit}>
      <Label class="mt-[5px] block text-[11px] font-medium text-foreground" for="entity-name">{copy.name}</Label>
      <Input id="entity-name" required minlength={2} autofocus bind:value={name} oninput={(event) => updateName(event.currentTarget.value)} placeholder={kind === 'applications' ? 'Acme Desktop' : 'Acme Inc.'} />
      <Label class="mt-[5px] block text-[11px] font-medium text-foreground" for="entity-slug">{copy.slug}</Label>
      <Input id="entity-slug" required minlength={2} pattern="[a-z0-9-]+" bind:value={slug} placeholder="acme-desktop" />
      {#if kind === 'applications'}
        <Label class="mt-[5px] block text-[11px] font-medium text-foreground" for="entity-key">{copy.stableKey}</Label>
        <Input id="entity-key" required minlength={2} pattern="[A-Za-z0-9_.-]+" bind:value={stableKey} placeholder="ACME_DESKTOP" />
        <Label class="mt-[5px] block text-[11px] font-medium text-foreground" for="entity-description">{copy.description} <span class="font-normal text-muted-foreground">({copy.optional})</span></Label>
        <Textarea class="min-h-[72px] resize-y text-[11px]" id="entity-description" rows={3} bind:value={description} placeholder={copy.descriptionPlaceholder} />
        <p class="mt-0.5 mb-1 text-[10px] leading-[1.5] text-muted-foreground">{copy.note}</p>
      {/if}
      <footer class="mt-[13px] flex justify-end gap-2 border-t border-border pt-3.5">
        <Button variant="outline" type="button" onclick={onClose}>{copy.cancel}</Button>
        <Button type="submit" loading={pending} loadingLabel={copy.creating}>{copy.create}</Button>
      </footer>
    </form>
  </DialogContent>
</Dialog>
