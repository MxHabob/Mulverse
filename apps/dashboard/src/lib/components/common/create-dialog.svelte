<script lang="ts">
  import { createMutation, useQueryClient } from '@tanstack/svelte-query';
  import { X } from '@lucide/svelte';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import {
    createApplicationMutationOptions,
    createCustomerMutationOptions,
  } from '#lib/queries.js';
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

  let { open, kind, locale, onClose = () => {}, onCreated = () => {} }: Props = $props();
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
        await createApplicationMutation.mutateAsync({
          name: name.trim(),
          slug: slug.trim(),
          stable_key: stableKey.trim(),
          description: description.trim() || undefined,
        });
      } else {
        await createCustomerMutation.mutateAsync({ name: name.trim(), slug: slug.trim() });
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

{#if open}
  <div class="fixed inset-0 z-[100] grid place-items-center bg-black/40 p-[18px] backdrop-blur-sm" role="presentation" onclick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <dialog open class="animate-in fade-in zoom-in-95 w-full max-w-[440px] overflow-y-auto rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-lg)] duration-150 max-h-[min(90vh,680px)]" aria-modal="true" aria-labelledby="create-title">
      <header class="mb-[18px] flex items-start justify-between"><h2 id="create-title" class="m-0 text-base font-semibold tracking-[-0.02em] rtl:tracking-normal">{copy.title}</h2><Button variant="ghost" size="icon" aria-label={copy.close} onclick={onClose}><X size={17} /></Button></header>
      {#if error}<div class="mb-3 rounded-md border border-destructive/25 bg-destructive/5 px-2.5 py-[9px] text-[11px] leading-[1.45] text-destructive" role="alert">{error}</div>{/if}
      <form class="grid gap-2" onsubmit={submit}>
        <label class="mt-[5px] text-[11px] font-medium text-foreground" for="entity-name">{copy.name}</label>
        <Input id="entity-name" required minlength={2} autofocus bind:value={name} oninput={(event) => updateName(event.currentTarget.value)} placeholder={kind === 'applications' ? 'Acme Desktop' : 'Acme Inc.'} />
        <label class="mt-[5px] text-[11px] font-medium text-foreground" for="entity-slug">{copy.slug}</label>
        <Input id="entity-slug" required minlength={2} pattern="[a-z0-9-]+" bind:value={slug} placeholder="acme-desktop" />
        {#if kind === 'applications'}
          <label class="mt-[5px] text-[11px] font-medium text-foreground" for="entity-key">{copy.stableKey}</label>
          <Input id="entity-key" required minlength={2} pattern="[A-Za-z0-9_.-]+" bind:value={stableKey} placeholder="ACME_DESKTOP" />
          <label class="mt-[5px] text-[11px] font-medium text-foreground" for="entity-description">{copy.description} <span class="font-normal text-muted-foreground">({copy.optional})</span></label>
          <textarea class="min-h-[72px] resize-y rounded-md border border-input bg-background px-2.5 py-[9px] text-[11px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/20" id="entity-description" rows="3" bind:value={description} placeholder={copy.descriptionPlaceholder}></textarea>
          <p class="mt-0.5 mb-1 text-[10px] leading-[1.5] text-muted-foreground">{copy.note}</p>
        {/if}
        <footer class="mt-[13px] flex justify-end gap-2 border-t border-border pt-3.5">
          <Button variant="outline" type="button" onclick={onClose}>{copy.cancel}</Button>
          <Button type="submit" loading={pending} loadingLabel={copy.creating}>{copy.create}</Button>
        </footer>
      </form>
    </dialog>
  </div>
{/if}
