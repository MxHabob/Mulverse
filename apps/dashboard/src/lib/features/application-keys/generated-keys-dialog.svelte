<script lang="ts">
  import { Check, Copy, FileSpreadsheet, KeyRound } from '@lucide/svelte';
  import type { GeneratedKeyResponse } from '@mulverse/sdk';
  import { downloadText } from '@mulverse/svelte-grid';
  import { Button } from '@mulverse/ui/components/ui/button';
  import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
  } from '@mulverse/ui/components/ui/dialog';
  import type { DashboardLocale } from '#lib/core/dashboard-context.js';
  import { translateStatus } from '#lib/localization.js';
  import { m } from '#lib/paraglide/messages.js';

  type Props = {
    open?: boolean;
    keys: GeneratedKeyResponse[];
    locale: DashboardLocale;
    onNotify: (message: string, variant?: 'success' | 'error' | 'info') => void;
    onClose?: () => void;
  };

  let {
    open = $bindable(false),
    keys,
    locale,
    onNotify,
    onClose,
  }: Props = $props();

  let copiedKeyIndex = $state<number | null>(null);

  function text(value: unknown): string {
    return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  }

  function formatDate(value: unknown): string {
    const timestamp = text(value);
    if (!timestamp) return m.dashboard_never();
    const date = new Date(timestamp);
    const dateLocale = locale === 'ar' ? 'ar' : 'en-US';
    return Number.isNaN(date.getTime())
      ? timestamp
      : date.toLocaleDateString(dateLocale, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function escapeCsvValue(value: string): string {
    const safeValue = /^[\t\r ]*[=+\-@]/.test(value) ? `'${value}` : value;
    return `"${safeValue.replace(/"/g, '""')}"`;
  }

  async function copyKeyValue(rawKey: string, index: number | null = null): Promise<void> {
    try {
      await navigator.clipboard.writeText(rawKey);
      copiedKeyIndex = index;
      onNotify(m.dashboard_key_copied(), 'success');
      if (index !== null) {
        window.setTimeout(() => {
          if (copiedKeyIndex === index) copiedKeyIndex = null;
        }, 1800);
      }
    } catch (reason) {
      onNotify(reason instanceof Error ? reason.message : m.dashboard_copy_key(), 'error');
    }
  }

  async function copyAllKeys(): Promise<void> {
    await copyKeyValue(keys.map((item) => item.raw_key).join('\n'), null);
  }

  function downloadExcelTemplate(): void {
    if (keys.length === 0) return;
    const headers = [
      m.dashboard_column_key(),
      'Prefix',
      m.dashboard_column_type(),
      m.dashboard_column_customer(),
      m.dashboard_column_plan(),
      m.dashboard_key_expires(),
      m.dashboard_license_validity_days(),
      m.dashboard_column_status(),
    ];
    const records = [
      headers,
      ...keys.map((item) => {
        const keyRecord = item.application_key;
        return [
          item.raw_key,
          text(keyRecord.key_prefix),
          keyRecord.key_type === 'customer_bound'
            ? m.dashboard_customer_bound_key()
            : m.dashboard_redeemable_key(),
          text(keyRecord.customer_name) || '—',
          text(keyRecord.plan_name ?? keyRecord.edition_name) || '—',
          formatDate(keyRecord.expires_at),
          keyRecord.license_validity_days ? String(keyRecord.license_validity_days) : m.dashboard_never(),
          translateStatus(text(keyRecord.status), locale),
        ];
      }),
    ];
    const csv = `\uFEFF${records
      .map((record) => record.map(escapeCsvValue).join(','))
      .join('\r\n')}`;
    const timestamp = new Date().toISOString().slice(0, 10);
    downloadText(`application-keys-${timestamp}.csv`, csv, 'text/csv;charset=utf-8');
  }

  function handleClose(): void {
    open = false;
    copiedKeyIndex = null;
    onClose?.();
  }
</script>

<Dialog
  bind:open
  onOpenChange={(isOpen) => {
    if (!isOpen) handleClose();
  }}
>
  <DialogContent class="flex max-h-[85dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
    <DialogHeader class="shrink-0 border-b border-border px-5 py-4">
      <DialogTitle class="flex items-center gap-2 text-base">
        <span class="grid size-7 place-items-center rounded-md bg-primary/10 text-primary">
          <KeyRound size={15} />
        </span>
        {keys.length > 1
          ? m.dashboard_keys_created({ count: String(keys.length) })
          : m.dashboard_key_created()}
      </DialogTitle>
      <DialogDescription class="text-xs text-muted-foreground">
        {m.dashboard_key_created_once()}
      </DialogDescription>
    </DialogHeader>

    <div class="min-h-0 flex-1 space-y-2 overflow-y-auto px-5 py-4 scrollbar-none">
      {#each keys as item, index (item.application_key.id)}
        <div class="flex flex-col gap-2 rounded-lg border border-border bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0 flex-1 space-y-1">
            <code class="block break-all font-mono text-xs font-medium text-foreground sm:text-sm" dir="ltr">
              {item.raw_key}
            </code>
            <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
              <span>{item.application_key.plan_name ?? item.application_key.edition_name ?? '—'}</span>
              {#if item.application_key.customer_name}
                <span>·</span>
                <span>{item.application_key.customer_name}</span>
              {/if}
              <span>·</span>
              <span>{formatDate(item.application_key.expires_at)}</span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            class="shrink-0 self-end sm:self-center"
            onclick={() => copyKeyValue(item.raw_key, index)}
          >
            {#if copiedKeyIndex === index}
              <Check size={14} class="text-emerald-500" />
            {:else}
              <Copy size={14} />
            {/if}
            {m.dashboard_copy_key()}
          </Button>
        </div>
      {/each}
    </div>

    <DialogFooter class="shrink-0 flex-col-reverse gap-2 border-t border-border bg-muted/20 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
      <Button variant="outline" size="sm" class="w-full sm:w-auto" onclick={downloadExcelTemplate}>
        <FileSpreadsheet size={14} />
        {m.dashboard_download_excel_template()}
      </Button>
      <div class="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
        {#if keys.length > 1}
          <Button variant="outline" size="sm" class="w-full sm:w-auto" onclick={copyAllKeys}>
            <Copy size={14} />
            {m.dashboard_copy_all_keys()}
          </Button>
        {/if}
        <Button size="sm" class="w-full sm:w-auto" onclick={handleClose}>
          {m.dashboard_close_dialog()}
        </Button>
      </div>
    </DialogFooter>
  </DialogContent>
</Dialog>
