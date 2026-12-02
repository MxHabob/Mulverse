<script lang="ts">
  import { X } from '@lucide/svelte';
  import type { CatalogItemStatus, CreateEditionRequest, UpdateEditionRequest } from '@mulverse/sdk';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
  } from '@mulverse/ui/components/ui/select';
  import {
    Sheet,
    SheetContent,
    SheetFooter,
    SheetHeader,
    SheetTitle,
  } from '@mulverse/ui/components/ui/sheet';
  import { m } from '#lib/paraglide/messages.js';

  type Props = {
    open: boolean;
    mode: 'create' | 'edit';
    initialValues?: {
      name: string;
      stable_key: string;
      description: string;
      status: CatalogItemStatus;
    };
    onCreate: (values: CreateEditionRequest) => Promise<void>;
    onUpdate: (values: UpdateEditionRequest) => Promise<void>;
    onClose: () => void;
  };

  let {
    open = $bindable(false),
    mode,
    initialValues,
    onCreate,
    onUpdate,
    onClose,
  }: Props = $props();

  let name = $state('');
  let stableKey = $state('');
  let description = $state('');
  let status = $state<CatalogItemStatus>('active');
  let pending = $state(false);
  let formError = $state('');

  $effect(() => {
    if (open) {
      name = initialValues?.name ?? '';
      stableKey = initialValues?.stable_key ?? '';
      description = initialValues?.description ?? '';
      status = initialValues?.status ?? 'active';
      formError = '';
    }
  });

  const statusItems = [
    { value: 'active', label: m.dashboard_active() },
    { value: 'deprecated', label: m.dashboard_deprecated() },
    { value: 'disabled', label: m.dashboard_disabled() },
  ];

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    formError = '';
    pending = true;
    try {
      if (mode === 'create') {
        await onCreate({
          name: name.trim(),
          stable_key: stableKey.trim(),
          description: description.trim() || null,
        });
      } else {
        await onUpdate({
          name: name.trim(),
          description: description.trim() || null,
          status,
        });
      }
      onClose();
    } catch (err) {
      formError = err instanceof Error ? err.message : m.dashboard_action_failed();
    } finally {
      pending = false;
    }
  }
</script>

<Sheet bind:open onOpenChange={(next) => !next && onClose()}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">{m.dashboard_editions()}</SheetTitle>
      <Button variant="ghost" size="icon" aria-label={m.dashboard_cancel()} onclick={onClose}>
        <X size={15} />
      </Button>
    </SheetHeader>
    <form class="flex min-h-0 flex-1 flex-col" onsubmit={submit}>
      <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
        <div class="flex flex-col gap-1.5">
          <Label for="edition-name">{m.dashboard_column_name()}</Label>
          <Input id="edition-name" bind:value={name} required />
        </div>
        {#if mode === 'create'}
          <div class="flex flex-col gap-1.5">
            <Label for="edition-key">Stable key</Label>
            <Input id="edition-key" bind:value={stableKey} placeholder="STANDARD" required />
          </div>
        {/if}
        <div class="flex flex-col gap-1.5">
          <Label for="edition-desc">{m.dashboard_column_description()}</Label>
          <Input id="edition-desc" bind:value={description} />
        </div>
        {#if mode === 'edit'}
          <div class="flex flex-col gap-1.5">
            <Label>{m.dashboard_column_status()}</Label>
            <Select type="single" bind:value={status} items={statusItems}>
              <SelectTrigger class="w-full">
                {statusItems.find((s) => s.value === status)?.label ?? status}
              </SelectTrigger>
              <SelectContent>
                {#each statusItems as item (item.value)}
                  <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
                {/each}
              </SelectContent>
            </Select>
          </div>
        {/if}
        {#if formError}
          <p class="m-0 text-xs text-destructive" role="alert">{formError}</p>
        {/if}
      </div>
      <SheetFooter class="shrink-0 flex-row justify-end gap-2 border-t border-border px-4 py-3">
        <Button type="button" variant="outline" size="sm" onclick={onClose}>
          {m.dashboard_cancel()}
        </Button>
        <Button type="submit" size="sm" loading={pending}>
          {m.dashboard_save_changes()}
        </Button>
      </SheetFooter>
    </form>
  </SheetContent>
</Sheet>
