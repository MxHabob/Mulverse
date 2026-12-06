<script lang="ts">
  import { getContext } from 'svelte';
  import { createQuery, useQueryClient } from '@tanstack/svelte-query';
  import { KeyRound, Plug, ShieldCheck, X } from '@lucide/svelte';
  import type {
    SupplierAccountSummary,
    SupplierKind,
    SupplierKindMetaDto,
    TestSupplierConnectionResult,
  } from '#lib/commerce-sdk/index.js';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import { Switch } from '@mulverse/ui/components/ui/switch';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import {
    accountSnapshotsQueryOptions,
    runCreateSupplierAccount,
    runRotateSupplierKey,
    runTestSupplierConnection,
    runUpdateSupplierAccount,
  } from '#lib/commerce-queries.js';
  import { m } from '#lib/paraglide/messages.js';
  import SupplierMark from './supplier-mark.svelte';
  import {
    authModeLabel,
    formatLatency,
    formatNumber,
    formatShortDate,
    getSupplierIdentity,
    statusLabel,
  } from './commerce-utils.js';

  type Props = {
    kinds: SupplierKindMetaDto[];
    onAccountCreated?: (account: SupplierAccountSummary) => void;
  };

  let { kinds, onAccountCreated }: Props = $props();

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const queryClient = useQueryClient();
  const locale = $derived(dashboard.state.locale.current);

  function tr(fn: () => string): string {
    void locale;
    return fn();
  }

  // Add account state
  let addOpen = $state(false);
  let addKind = $state<SupplierKind>('canboso');
  let addLabel = $state('');
  let addBaseUrl = $state('');
  let addCurrency = $state('USD');
  let addInterval = $state('300');
  let addTimeout = $state('10000');
  let addEnabled = $state(true);
  let addApiKey = $state('');
  let savingAdd = $state(false);
  let testingAdd = $state(false);
  let addTestResult = $state<TestSupplierConnectionResult | null>(null);

  // Edit account state
  let editAccount = $state<SupplierAccountSummary | null>(null);
  let editOpen = $state(false);
  let editLabel = $state('');
  let editBaseUrl = $state('');
  let editCurrency = $state('USD');
  let editInterval = $state('300');
  let editTimeout = $state('10000');
  let editEnabled = $state(true);
  let savingEdit = $state(false);
  let testingEdit = $state(false);
  let editTestResult = $state<TestSupplierConnectionResult | null>(null);

  // Rotate key state
  let keyAccount = $state<SupplierAccountSummary | null>(null);
  let keyOpen = $state(false);
  let keySecret = $state('');
  let keyEnable = $state(true);
  let savingKey = $state(false);
  let testingKey = $state(false);
  let keyTestResult = $state<TestSupplierConnectionResult | null>(null);

  // Snapshots drawer state
  let snapshotsAccount = $state<SupplierAccountSummary | null>(null);
  let snapshotsOpen = $state(false);
  const snapshotsQuery = createQuery(() =>
    accountSnapshotsQueryOptions(snapshotsAccount?.id ?? ''),
  );
  const snapshots = $derived(snapshotsQuery.data ?? []);

  const selectedAddKindMeta = $derived(kinds.find((k) => k.supplier_kind === addKind));

  export function openAdd(preferredKind?: SupplierKind): void {
    const targetKind = preferredKind ?? kinds[0]?.supplier_kind ?? 'canboso';
    const meta = kinds.find((k) => k.supplier_kind === targetKind);
    addKind = targetKind;
    addBaseUrl = meta?.default_base_url ?? '';
    addLabel = '';
    addCurrency = 'USD';
    addInterval = '300';
    addTimeout = '10000';
    addEnabled = true;
    addApiKey = '';
    addTestResult = null;
    addOpen = true;
  }

  export function openEdit(acc: SupplierAccountSummary): void {
    editAccount = acc;
    editLabel = acc.account_label;
    editBaseUrl = acc.base_url;
    editCurrency = acc.default_currency;
    editInterval = String(acc.sync_interval_secs);
    editTimeout = String(acc.timeout_ms);
    editEnabled = acc.enabled;
    editTestResult = null;
    editOpen = true;
  }

  export function openRotateKey(acc: SupplierAccountSummary): void {
    keyAccount = acc;
    keySecret = '';
    keyEnable = true;
    keyTestResult = null;
    keyOpen = true;
  }

  export function openSnapshots(acc: SupplierAccountSummary): void {
    snapshotsAccount = acc;
    snapshotsOpen = true;
  }

  function handleKindSelect(kindValue: SupplierKind): void {
    addKind = kindValue;
    addTestResult = null;
    const meta = kinds.find((k) => k.supplier_kind === kindValue);
    if (meta) addBaseUrl = meta.default_base_url;
  }

  async function runConnectionProbe(
    input: {
      account_id?: string | null;
      supplier_kind: SupplierKind;
      base_url?: string | null;
      timeout_ms?: number | null;
      api_key?: string | null;
    },
    setTesting: (busy: boolean) => void,
    setResult: (result: TestSupplierConnectionResult | null) => void,
  ): Promise<void> {
    setTesting(true);
    setResult(null);
    try {
      const res = await runTestSupplierConnection(input);
      setResult(res);
      if (res.ok) {
        dashboard.notify(
          locale === 'ar'
            ? `نجح اختبار الاتصال (${formatLatency(res.latency_ms, locale)}) — ${formatNumber(res.product_count, locale)} عرض`
            : `Connection verified (${formatLatency(res.latency_ms, locale)}) — ${formatNumber(res.product_count, locale)} offers`,
        );
      } else {
        dashboard.notify(
          res.error ?? (locale === 'ar' ? 'فشل اختبار الاتصال.' : 'Connection test failed.'),
          'error',
        );
      }
    } catch (err) {
      dashboard.notify(
        err instanceof Error
          ? err.message
          : (locale === 'ar' ? 'تعذر اختبار الاتصال.' : 'Connection test failed.'),
        'error',
      );
    } finally {
      setTesting(false);
    }
  }

  async function submitCreateAccount(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    savingAdd = true;
    try {
      const created = await runCreateSupplierAccount(queryClient, {
        supplier_kind: addKind,
        account_label: addLabel.trim(),
        base_url: addBaseUrl.trim() || null,
        default_currency: addCurrency.trim() || 'USD',
        sync_interval_secs: Number(addInterval) || 300,
        timeout_ms: Number(addTimeout) || 10000,
        enabled: addEnabled,
        api_key: addApiKey.trim() || null,
      });
      addApiKey = '';
      addTestResult = null;
      addOpen = false;
      onAccountCreated?.(created);
      dashboard.notify(
        locale === 'ar'
          ? `تمت إضافة حساب المورّد «${created.account_label}» وتشفيره بنجاح.`
          : `Added supplier account "${created.account_label}" securely.`,
      );
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذر الحفظ.' : 'Failed to create account.'),
        'error',
      );
    } finally {
      savingAdd = false;
    }
  }

  async function submitEditAccount(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    if (!editAccount) return;
    savingEdit = true;
    try {
      await runUpdateSupplierAccount(queryClient, editAccount.id, {
        account_label: editLabel.trim(),
        base_url: editBaseUrl.trim(),
        default_currency: editCurrency.trim(),
        sync_interval_secs: Number(editInterval) || 300,
        timeout_ms: Number(editTimeout) || 10000,
        enabled: editEnabled,
      });
      editOpen = false;
      dashboard.notify(locale === 'ar' ? 'تم تحديث إعدادات حساب المورّد.' : 'Supplier account settings updated.');
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذر التحديث.' : 'Update failed.'),
        'error',
      );
    } finally {
      savingEdit = false;
    }
  }

  async function submitRotateKey(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    if (!keyAccount || !keySecret.trim()) return;
    savingKey = true;
    try {
      await runRotateSupplierKey(queryClient, keyAccount.id, {
        api_key: keySecret.trim(),
        enable: keyEnable,
      });
      keySecret = '';
      keyTestResult = null;
      keyOpen = false;
      dashboard.notify(
        locale === 'ar'
          ? 'تم تشفير المفتاح الجديد وحفظه داخل الخزنة بأمان.'
          : 'New API key encrypted and saved in server vault.',
      );
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذر حفظ المفتاح.' : 'Key update failed.'),
        'error',
      );
    } finally {
      savingKey = false;
    }
  }
</script>

<!-- Add Supplier Account Sheet -->
<Sheet bind:open={addOpen}>
  <SheetContent side="end" class="flex w-full max-w-lg flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="flex-row items-center justify-between border-b border-[var(--dash-hairline)] px-5 py-4">
      <div class="flex items-center gap-2.5">
        <SupplierMark kind={addKind} size="sm" />
        <div class="grid gap-0.5">
          <SheetTitle class="text-base font-semibold">{tr(m.commerce_add_account)}</SheetTitle>
          <span class="text-[11px] text-muted-foreground">
            {locale === 'ar' ? 'اختبار GET قبل الحفظ · تشفير AES-256-GCM' : 'GET-only test before save · AES-256-GCM vault'}
          </span>
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={tr(m.dashboard_close_dialog)}
        onclick={() => {
          addOpen = false;
        }}
      >
        <X size={15} />
      </Button>
    </SheetHeader>

    <form class="grid gap-4 overflow-y-auto p-5" onsubmit={submitCreateAccount}>
      <div class="grid gap-1.5">
        <Label for="vault-add-kind">{locale === 'ar' ? 'المورّد' : 'Supplier'}</Label>
        <select
          id="vault-add-kind"
          class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground"
          value={addKind}
          onchange={(e) => handleKindSelect(e.currentTarget.value as SupplierKind)}
        >
          {#each kinds as k (k.supplier_kind)}
            <option value={k.supplier_kind}>
              {getSupplierIdentity(k.supplier_kind).name} ({authModeLabel(k.default_auth_mode)})
            </option>
          {/each}
        </select>
        {#if selectedAddKindMeta}
          <span class="text-[11px] text-muted-foreground">
            {locale === 'ar' ? 'طريقة المصادقة الرسمية:' : 'Documented authentication:'}
            <code class="font-mono text-foreground">{authModeLabel(selectedAddKindMeta.default_auth_mode)}</code>
          </span>
        {/if}
      </div>

      <div class="grid gap-1.5">
        <Label for="vault-add-label">{locale === 'ar' ? 'اسم حساب المورّد' : 'Supplier Account Name'}</Label>
        <Input
          id="vault-add-label"
          required
          placeholder={locale === 'ar' ? 'مثال: حساب Canboso الأساسي' : 'e.g. Canboso Account 1'}
          bind:value={addLabel}
        />
      </div>

      <div class="grid gap-1.5">
        <Label for="vault-add-url">{locale === 'ar' ? 'رابط API الرسمي (HTTPS)' : 'Official API Base URL (HTTPS)'}</Label>
        <Input id="vault-add-url" required dir="ltr" bind:value={addBaseUrl} />
      </div>

      <div class="grid grid-cols-3 gap-3">
        <div class="grid gap-1.5">
          <Label for="vault-add-curr">{locale === 'ar' ? 'العملة الافتراضية' : 'Currency'}</Label>
          <Input id="vault-add-curr" dir="ltr" bind:value={addCurrency} />
        </div>
        <div class="grid gap-1.5">
          <Label for="vault-add-int">{locale === 'ar' ? 'فترة المزامنة (ث)' : 'Sync Interval (s)'}</Label>
          <Input id="vault-add-int" type="number" min="30" dir="ltr" bind:value={addInterval} />
        </div>
        <div class="grid gap-1.5">
          <Label for="vault-add-to">{locale === 'ar' ? 'المهلة (مللي ث)' : 'Timeout (ms)'}</Label>
          <Input id="vault-add-to" type="number" min="1000" dir="ltr" bind:value={addTimeout} />
        </div>
      </div>

      <div class="grid gap-1.5">
        <Label for="vault-add-key">
          {locale === 'ar' ? 'مفتاح API (اختياري الآن — يُشفّر فورياً على الخادم)' : 'Supplier API Key (Optional — encrypted immediately on server)'}
        </Label>
        <Input
          id="vault-add-key"
          type="password"
          autocomplete="off"
          dir="ltr"
          placeholder="••••••••••••"
          bind:value={addApiKey}
        />
      </div>

      <div class="flex items-center justify-between rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3">
        <div class="grid gap-0.5">
          <span class="text-xs font-medium text-foreground">
            {locale === 'ar' ? 'تفعيل المزامنة الدورية لهذا الحساب' : 'Enable periodic syncing for this account'}
          </span>
          <span class="text-[11px] text-muted-foreground">
            {locale === 'ar' ? 'قراءة فقط عبر GET دون أي عمليات شراء أو تعديل' : 'Read-only GET endpoints only — zero purchase calls'}
          </span>
        </div>
        <Switch bind:checked={addEnabled} />
      </div>

      {@render connectionTestBanner(addTestResult)}

      <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          disabled={testingAdd || savingAdd}
          onclick={() =>
            runConnectionProbe(
              {
                supplier_kind: addKind,
                base_url: addBaseUrl.trim() || null,
                timeout_ms: Number(addTimeout) || 10000,
                api_key: addApiKey.trim() || null,
              },
              (v) => {
                testingAdd = v;
              },
              (v) => {
                addTestResult = v;
              },
            )}
        >
          <Plug size={13} class={testingAdd ? 'animate-pulse' : ''} />
          {testingAdd ? (locale === 'ar' ? 'جارٍ الاختبار...' : 'Testing...') : tr(m.commerce_test_connection)}
        </Button>

        <div class="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onclick={() => {
              addOpen = false;
            }}
          >
            {tr(m.dashboard_cancel)}
          </Button>
          <Button type="submit" disabled={savingAdd}>
            {savingAdd ? (locale === 'ar' ? 'جارٍ الحفظ...' : 'Saving...') : tr(m.commerce_add_account)}
          </Button>
        </div>
      </div>
    </form>
  </SheetContent>
</Sheet>

<!-- Edit Account Sheet -->
<Sheet bind:open={editOpen}>
  <SheetContent side="end" class="flex w-full max-w-lg flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="flex-row items-center justify-between border-b border-[var(--dash-hairline)] px-5 py-4">
      <div class="flex items-center gap-2.5">
        {#if editAccount}
          <SupplierMark kind={editAccount.supplier_kind} size="sm" />
        {/if}
        <SheetTitle class="text-base font-semibold">{tr(m.commerce_edit_account)}</SheetTitle>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={tr(m.dashboard_close_dialog)}
        onclick={() => {
          editOpen = false;
        }}
      >
        <X size={15} />
      </Button>
    </SheetHeader>

    <form class="grid gap-4 overflow-y-auto p-5" onsubmit={submitEditAccount}>
      <div class="grid gap-1.5">
        <Label for="vault-edit-label">{locale === 'ar' ? 'اسم حساب المورّد' : 'Supplier Account Name'}</Label>
        <Input id="vault-edit-label" required bind:value={editLabel} />
      </div>
      <div class="grid gap-1.5">
        <Label for="vault-edit-url">{locale === 'ar' ? 'رابط API الرسمي' : 'API Base URL'}</Label>
        <Input id="vault-edit-url" required dir="ltr" bind:value={editBaseUrl} />
      </div>
      <div class="grid grid-cols-3 gap-3">
        <div class="grid gap-1.5">
          <Label for="vault-edit-curr">{locale === 'ar' ? 'العملة' : 'Currency'}</Label>
          <Input id="vault-edit-curr" dir="ltr" bind:value={editCurrency} />
        </div>
        <div class="grid gap-1.5">
          <Label for="vault-edit-int">{locale === 'ar' ? 'كل (ثانية)' : 'Interval (s)'}</Label>
          <Input id="vault-edit-int" type="number" min="30" dir="ltr" bind:value={editInterval} />
        </div>
        <div class="grid gap-1.5">
          <Label for="vault-edit-to">{locale === 'ar' ? 'المهلة (مللي ث)' : 'Timeout (ms)'}</Label>
          <Input id="vault-edit-to" type="number" min="1000" dir="ltr" bind:value={editTimeout} />
        </div>
      </div>

      <div class="flex items-center justify-between rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3">
        <span class="text-xs font-medium">{locale === 'ar' ? 'حساب مفعّل للمزامنة' : 'Account Enabled'}</span>
        <Switch bind:checked={editEnabled} />
      </div>

      {@render connectionTestBanner(editTestResult)}

      <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          disabled={!editAccount || testingEdit || savingEdit}
          onclick={() => {
            if (!editAccount) return;
            return runConnectionProbe(
              {
                account_id: editAccount.id,
                supplier_kind: editAccount.supplier_kind,
                base_url: editBaseUrl.trim() || null,
                timeout_ms: Number(editTimeout) || 10000,
              },
              (v) => {
                testingEdit = v;
              },
              (v) => {
                editTestResult = v;
              },
            );
          }}
        >
          <Plug size={13} class={testingEdit ? 'animate-pulse' : ''} />
          {testingEdit ? (locale === 'ar' ? 'جارٍ الاختبار...' : 'Testing...') : tr(m.commerce_test_connection)}
        </Button>

        <div class="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onclick={() => {
              editOpen = false;
            }}
          >
            {tr(m.dashboard_cancel)}
          </Button>
          <Button type="submit" disabled={savingEdit}>
            {savingEdit ? '...' : (locale === 'ar' ? 'حفظ التعديلات' : 'Save Changes')}
          </Button>
        </div>
      </div>
    </form>
  </SheetContent>
</Sheet>

<!-- Rotate API Key Sheet -->
<Sheet bind:open={keyOpen}>
  <SheetContent side="end" class="flex w-full max-w-md flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="flex-row items-center justify-between border-b border-[var(--dash-hairline)] px-5 py-4">
      <div class="flex items-center gap-2.5">
        <span class="grid size-8 place-items-center rounded-lg border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)]">
          <KeyRound size={15} />
        </span>
        <div class="grid gap-0.5">
          <SheetTitle class="text-base font-semibold">{tr(m.commerce_rotate_key)}</SheetTitle>
          <span class="text-[11px] text-muted-foreground">{keyAccount?.account_label}</span>
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={tr(m.dashboard_close_dialog)}
        onclick={() => {
          keyOpen = false;
        }}
      >
        <X size={15} />
      </Button>
    </SheetHeader>

    <form class="grid gap-4 overflow-y-auto p-5" onsubmit={submitRotateKey}>
      <div class="flex items-start gap-2 rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3 text-xs text-muted-foreground">
        <ShieldCheck size={15} class="mt-0.5 shrink-0 text-[var(--store-verified)]" />
        <span>
          {locale === 'ar'
            ? 'يُشفّر المفتاح فوراً على الخادم باستخدام AES-256-GCM مع ربط AAD بمعرّف الحساب والمورّد، ولا يُعرض كنص صريح أبداً.'
            : 'Keys are encrypted immediately on the server with AES-256-GCM bound to account AAD and never exposed in plaintext.'}
        </span>
      </div>

      <div class="grid gap-1.5">
        <Label for="vault-rot-key">{locale === 'ar' ? 'مفتاح المورّد الجديد' : 'New Supplier API Key'}</Label>
        <Input
          id="vault-rot-key"
          type="password"
          required
          autocomplete="off"
          dir="ltr"
          placeholder="••••••••••••"
          bind:value={keySecret}
        />
      </div>

      <div class="flex items-center justify-between rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3">
        <span class="text-xs font-medium">
          {locale === 'ar' ? 'تفعيل الحساب بعد حفظ المفتاح' : 'Enable account after saving key'}
        </span>
        <Switch bind:checked={keyEnable} />
      </div>

      {@render connectionTestBanner(keyTestResult)}

      <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          disabled={!keyAccount || !keySecret.trim() || testingKey || savingKey}
          onclick={() => {
            if (!keyAccount) return;
            return runConnectionProbe(
              {
                account_id: keyAccount.id,
                supplier_kind: keyAccount.supplier_kind,
                base_url: keyAccount.base_url,
                timeout_ms: keyAccount.timeout_ms,
                api_key: keySecret.trim() || null,
              },
              (v) => {
                testingKey = v;
              },
              (v) => {
                keyTestResult = v;
              },
            );
          }}
        >
          <Plug size={13} class={testingKey ? 'animate-pulse' : ''} />
          {testingKey ? (locale === 'ar' ? 'جارٍ الاختبار...' : 'Testing...') : tr(m.commerce_test_connection)}
        </Button>

        <div class="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onclick={() => {
              keyOpen = false;
            }}
          >
            {tr(m.dashboard_cancel)}
          </Button>
          <Button type="submit" disabled={savingKey}>
            {savingKey ? '...' : (locale === 'ar' ? 'تشفير وحفظ المفتاح' : 'Encrypt & Save Key')}
          </Button>
        </div>
      </div>
    </form>
  </SheetContent>
</Sheet>

<!-- Snapshots History Sheet -->
<Sheet bind:open={snapshotsOpen}>
  <SheetContent side="end" class="flex w-full max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="flex-row items-center justify-between border-b border-[var(--dash-hairline)] px-5 py-4">
      <div class="flex items-center gap-2.5">
        {#if snapshotsAccount}
          <SupplierMark kind={snapshotsAccount.supplier_kind} size="sm" />
        {/if}
        <div class="grid gap-0.5">
          <SheetTitle class="text-base font-semibold">{tr(m.commerce_view_snapshots)}</SheetTitle>
          <span class="text-[11px] text-muted-foreground">{snapshotsAccount?.account_label}</span>
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={tr(m.dashboard_close_dialog)}
        onclick={() => {
          snapshotsOpen = false;
        }}
      >
        <X size={15} />
      </Button>
    </SheetHeader>

    <div class="grid gap-2.5 overflow-y-auto p-5">
      {#if snapshotsQuery.isLoading}
        <div class="h-16 animate-pulse rounded-xl bg-muted"></div>
        <div class="h-16 animate-pulse rounded-xl bg-muted"></div>
      {:else if snapshots.length === 0}
        <p class="m-0 py-8 text-center text-xs text-muted-foreground">
          {locale === 'ar' ? 'لا توجد لقطات مزامنة مسجلة لهذا الحساب بعد.' : 'No synchronization snapshots recorded yet for this account.'}
        </p>
      {:else}
        {#each snapshots as snap (snap.id)}
          <div class="grid gap-1.5 rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3.5 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">
                <Badge
                  variant={snap.status === 'healthy' || snap.status === 'not_modified' ? 'success' : 'failure'}
                  class="text-[11px]"
                >
                  {snap.status === 'healthy'
                    ? (locale === 'ar' ? 'ناجحة' : 'Healthy')
                    : snap.status === 'not_modified'
                      ? (locale === 'ar' ? 'دون تغيير (304)' : 'Not Modified')
                      : snap.status}
                </Badge>
                {#if snap.is_last_good}
                  <Badge variant="lime" class="text-[10px]">
                    {locale === 'ar' ? 'آخر نسخة صالحة' : 'Last Good'}
                  </Badge>
                {/if}
                <span class="dash-nums font-medium text-foreground">
                  {formatNumber(snap.product_count, locale)} {locale === 'ar' ? 'عرض' : 'offers'}
                </span>
              </div>
              <span class="dash-nums text-[11px] text-muted-foreground">
                {formatShortDate(snap.fetched_at, locale)}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
              <span class="dash-nums">{formatLatency(snap.latency_ms, locale)}</span>
              <span class="dash-nums">{formatNumber(Math.round(snap.payload_bytes / 1024), locale)} KB</span>
              {#if snap.error_message}
                <span class="text-destructive break-words">{snap.error_message}</span>
              {/if}
            </div>
          </div>
        {/each}
      {/if}
    </div>
  </SheetContent>
</Sheet>

{#snippet connectionTestBanner(res: TestSupplierConnectionResult | null)}
  {#if res}
    <div
      class={`grid gap-2 rounded-xl border p-3.5 text-xs ${
        res.ok
          ? 'border-emerald-500/40 bg-emerald-500/8'
          : 'border-destructive/40 bg-destructive/8'
      }`}
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <Badge variant={res.ok ? 'success' : 'failure'} class="text-[11px]">
            {res.ok
              ? (locale === 'ar' ? 'متصل بنجاح (GET فقط)' : 'Connected (GET-only)')
              : statusLabel(res.connection_status, locale)}
          </Badge>
          <span class="dash-nums font-mono text-[11px] text-muted-foreground">
            {formatLatency(res.latency_ms, locale)}
          </span>
        </div>
        <span class="font-mono text-[11px] text-muted-foreground" dir="ltr">{res.base_url}</span>
      </div>

      <div class="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] sm:grid-cols-3">
        <div>
          <span class="text-muted-foreground">{locale === 'ar' ? 'الرصيد:' : 'Balance:'}</span>
          <strong class="dash-nums ms-1 font-mono text-foreground" dir="ltr">
            {res.wallet_balance ? `${res.wallet_balance} ${res.wallet_currency ?? ''}` : '—'}
          </strong>
        </div>
        <div>
          <span class="text-muted-foreground">{locale === 'ar' ? 'العروض:' : 'Offers:'}</span>
          <strong class="dash-nums ms-1 font-mono text-foreground">{formatNumber(res.product_count, locale)}</strong>
          <span class="text-muted-foreground">({formatNumber(res.available_product_count, locale)})</span>
        </div>
        <div>
          <span class="text-muted-foreground">{locale === 'ar' ? 'المخزون:' : 'Stock:'}</span>
          <strong class="dash-nums ms-1 font-mono text-foreground">{formatNumber(res.finite_stock_total, locale)}</strong>
          {#if res.non_finite_available_count > 0}
            <span class="text-muted-foreground">+{formatNumber(res.non_finite_available_count, locale)}</span>
          {/if}
        </div>
        <div>
          <span class="text-muted-foreground">{locale === 'ar' ? 'العملات:' : 'Currencies:'}</span>
          <strong class="ms-1 font-mono text-foreground" dir="ltr">
            {res.offer_currencies.length > 0 ? res.offer_currencies.join(', ') : '—'}
          </strong>
        </div>
        <div>
          <span class="text-muted-foreground">{locale === 'ar' ? 'الصفحات:' : 'Pages:'}</span>
          <strong class="dash-nums ms-1 font-mono text-foreground">{formatNumber(res.pages_fetched, locale)}</strong>
        </div>
        {#if res.excluded_product_count > 0}
          <div>
            <span class="text-muted-foreground">{locale === 'ar' ? 'مستبعد:' : 'Excluded:'}</span>
            <strong class="dash-nums ms-1 font-mono text-foreground">{formatNumber(res.excluded_product_count, locale)}</strong>
          </div>
        {/if}
      </div>

      {#if res.error}
        <p class="m-0 text-[11px] text-destructive break-words">{res.error}</p>
      {/if}
      {#if res.rate_limit_until}
        <p class="m-0 text-[11px] text-amber-600 dark:text-amber-400">
          {locale === 'ar'
            ? `حد المعدل حتى ${formatShortDate(res.rate_limit_until, locale)}`
            : `Rate-limited until ${formatShortDate(res.rate_limit_until, locale)}`}
        </p>
      {/if}
    </div>
  {/if}
{/snippet}
