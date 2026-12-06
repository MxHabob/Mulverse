<script lang="ts">
  import { goto } from '$app/navigation';
  import { getContext } from 'svelte';
  import { createQuery, useQueryClient } from '@tanstack/svelte-query';
  import {
    Activity,
    AlertTriangle,
    ArrowUpRight,
    Clock,
    Edit3,
    History,
    KeyRound,
    Plus,
    RefreshCw,
    RotateCcw,
    Search,
    ShieldOff,
    Trash2,
  } from '@lucide/svelte';
  import type {
    SupplierAccountSummary,
    SupplierConnectionStatus,
    SupplierKind,
  } from '#lib/commerce-sdk/index.js';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Tabs, TabsContent, TabsList, TabsTrigger } from '@mulverse/ui/components/ui/tabs';
  import MulverseLoader from '#lib/components/mulverse-loader.svelte';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import {
    commerceAuditQueryOptions,
    commerceOverviewQueryOptions,
    isCommerceForbidden,
    offerChangesQueryOptions,
    runDeleteSupplierAccount,
    runResetSupplierCooldown,
    runRetryFailedSyncs,
    runRevokeSupplierKey,
    runSyncAllSuppliers,
    runSyncSupplierAccount,
    supplierAccountsQueryOptions,
    supplierKindsQueryOptions,
  } from '#lib/commerce-queries.js';
  import { m } from '#lib/paraglide/messages.js';
  import AccountVaultSheets from './account-vault-sheets.svelte';
  import CommerceSubnav from './commerce-subnav.svelte';
  import SupplierMark from './supplier-mark.svelte';
  import {
    authModeLabel,
    changeKindLabel,
    formatLatency,
    formatNumber,
    formatShortDate,
    getSupplierIdentity,
    readRememberedSupplierAccount,
    rememberSupplierAccount,
    statusBadgeVariant,
    statusLabel,
    SUPPLIER_ORDER,
  } from './commerce-utils.js';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const queryClient = useQueryClient();
  const locale = $derived(dashboard.state.locale.current);

  function tr(fn: () => string): string {
    void locale;
    return fn();
  }

  const overviewQuery = createQuery(() => commerceOverviewQueryOptions());
  const kindsQuery = createQuery(() => supplierKindsQueryOptions());
  const accountsQuery = createQuery(() => supplierAccountsQueryOptions());
  const changesQuery = createQuery(() => offerChangesQueryOptions());
  const auditQuery = createQuery(() => commerceAuditQueryOptions());

  const overview = $derived(overviewQuery.data);
  const kinds = $derived(kindsQuery.data ?? []);
  const accounts = $derived(accountsQuery.data ?? []);
  const changes = $derived(changesQuery.data ?? []);
  const auditEvents = $derived(auditQuery.data ?? []);

  const accessDenied = $derived(
    isCommerceForbidden(overviewQuery.error) || isCommerceForbidden(accountsQuery.error),
  );

  const initialKpiLoading = $derived(
    (overviewQuery.isLoading && !overview) || (accountsQuery.isLoading && accounts.length === 0),
  );
  const directoryError = $derived(
    !accessDenied && (accountsQuery.isError || kindsQuery.isError),
  );

  let vaultSheets: AccountVaultSheets | undefined = $state();
  let directorySearch = $state('');
  let directoryFilter = $state<'all' | 'active' | 'ready'>('all');
  let busyId = $state<string | null>(null);
  let bulkBusy = $state(false);
  let confirmDeleteId = $state<string | null>(null);

  type SupplierDirectoryGroup = {
    kind: SupplierKind;
    accounts: SupplierAccountSummary[];
    defaultBaseUrl: string;
    authMode: string;
    totalOffers: number;
    availableOffers: number;
    excludedOffers: number;
    finiteStockTotal: number;
    nonFiniteOpenCount: number;
    currencies: string[];
    aggregateStatus: SupplierConnectionStatus;
    latestSuccessAt: string | null;
    avgLatencyMs: number | null;
    hasErrors: boolean;
  };

  function computeAggregateStatus(accs: SupplierAccountSummary[]): SupplierConnectionStatus {
    if (accs.length === 0) return 'unconfigured';
    if (accs.some((a) => a.connection_status === 'error')) return 'error';
    if (accs.some((a) => a.connection_status === 'rate_limited')) return 'rate_limited';
    if (accs.some((a) => a.connection_status === 'degraded')) return 'degraded';
    if (accs.every((a) => a.connection_status === 'healthy')) return 'healthy';
    return 'unconfigured';
  }

  const supplierGroups = $derived.by<SupplierDirectoryGroup[]>(() => {
    const kindMap = new Map(kinds.map((k) => [k.supplier_kind, k]));
    const byKind = new Map<SupplierKind, SupplierAccountSummary[]>();
    for (const acc of accounts) {
      const list = byKind.get(acc.supplier_kind) ?? [];
      list.push(acc);
      byKind.set(acc.supplier_kind, list);
    }

    const orderedKinds = SUPPLIER_ORDER.filter((k) => kindMap.has(k) || byKind.has(k));
    return orderedKinds.map((kind) => {
      const meta = kindMap.get(kind);
      const list = [...(byKind.get(kind) ?? [])].sort((a, b) =>
        a.account_label.localeCompare(b.account_label),
      );
      const currencySet = new Set<string>();
      let totalOffers = 0;
      let availableOffers = 0;
      let excludedOffers = 0;
      let finiteStockTotal = 0;
      let nonFiniteOpenCount = 0;
      let latestSuccessAt: string | null = null;
      const latencies: number[] = [];

      for (const acc of list) {
        totalOffers += acc.product_count;
        availableOffers += acc.available_product_count;
        excludedOffers += acc.excluded_product_count;
        finiteStockTotal += acc.finite_stock_total;
        nonFiniteOpenCount += acc.non_finite_available_count;
        for (const c of acc.offer_currencies) currencySet.add(c);
        if (acc.wallet_currency) currencySet.add(acc.wallet_currency);
        if (acc.last_latency_ms != null) latencies.push(acc.last_latency_ms);
        if (acc.last_success_at && (!latestSuccessAt || acc.last_success_at > latestSuccessAt)) {
          latestSuccessAt = acc.last_success_at;
        }
      }

      return {
        kind,
        accounts: list,
        defaultBaseUrl: list[0]?.base_url ?? meta?.default_base_url ?? '',
        authMode: meta ? authModeLabel(meta.default_auth_mode) : (list[0] ? authModeLabel(list[0].auth_mode) : '—'),
        totalOffers,
        availableOffers,
        excludedOffers,
        finiteStockTotal,
        nonFiniteOpenCount,
        currencies: [...currencySet].sort(),
        aggregateStatus: computeAggregateStatus(list),
        latestSuccessAt,
        avgLatencyMs:
          latencies.length > 0
            ? Math.round(latencies.reduce((acc, n) => acc + n, 0) / latencies.length)
            : null,
        hasErrors: list.some((a) => Boolean(a.last_error)),
      };
    });
  });

  const activeGroups = $derived.by(() => {
    const q = directorySearch.trim().toLowerCase();
    return supplierGroups.filter((g) => {
      if (g.accounts.length === 0) return false;
      if (directoryFilter === 'ready') return false;
      if (!q) return true;
      const id = getSupplierIdentity(g.kind);
      return (
        id.name.toLowerCase().includes(q)
        || g.kind.includes(q)
        || id.domain.toLowerCase().includes(q)
        || g.currencies.some((c) => c.toLowerCase().includes(q))
        || g.accounts.some((a) => a.account_label.toLowerCase().includes(q))
      );
    });
  });

  const unconfiguredGroups = $derived.by(() => {
    const q = directorySearch.trim().toLowerCase();
    return supplierGroups.filter((g) => {
      if (g.accounts.length > 0) return false;
      if (directoryFilter === 'active') return false;
      if (!q) return true;
      const id = getSupplierIdentity(g.kind);
      return id.name.toLowerCase().includes(q) || g.kind.includes(q) || id.domain.toLowerCase().includes(q);
    });
  });

  const totalOffersAll = $derived(accounts.reduce((sum, a) => sum + a.product_count, 0));
  const totalFiniteStockAll = $derived(accounts.reduce((sum, a) => sum + a.finite_stock_total, 0));
  const totalOpenStockAll = $derived(accounts.reduce((sum, a) => sum + a.non_finite_available_count, 0));
  const activeSupplierCount = $derived(supplierGroups.filter((g) => g.accounts.length > 0).length);

  function openSupplierWorkspace(kind: SupplierKind, accountId?: string): void {
    const remembered = accountId || readRememberedSupplierAccount(kind);
    if (remembered) {
      rememberSupplierAccount(kind, remembered);
      void goto(`/suppliers/${encodeURIComponent(kind)}?account=${encodeURIComponent(remembered)}`);
      return;
    }
    void goto(`/suppliers/${encodeURIComponent(kind)}`);
  }

  async function handleSyncOne(acc: SupplierAccountSummary): Promise<void> {
    busyId = acc.id;
    try {
      const res = await runSyncSupplierAccount(queryClient, acc.id, true);
      if (res.error) {
        dashboard.notify(`${acc.account_label}: ${res.error}`, 'error');
      } else {
        const count = res.product_count ?? 0;
        dashboard.notify(
          locale === 'ar'
            ? `تمت مزامنة ${acc.account_label}: ${formatNumber(count, locale)} عرض (${formatLatency(res.latency_ms, locale)})`
            : `Synced ${acc.account_label}: ${formatNumber(count, locale)} offers (${formatLatency(res.latency_ms, locale)}).`,
        );
      }
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'فشلت المزامنة.' : 'Sync failed.'),
        'error',
      );
    } finally {
      busyId = null;
    }
  }

  async function handleSyncAll(): Promise<void> {
    bulkBusy = true;
    try {
      const results = await runSyncAllSuppliers(queryClient, true);
      const ok = results.filter((r) => !r.error).length;
      dashboard.notify(
        locale === 'ar'
          ? `اكتملت المزامنة: ${formatNumber(ok, locale)} من أصل ${formatNumber(results.length, locale)} حساب`
          : `Sync completed: ${ok}/${results.length} supplier accounts succeeded.`,
      );
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'فشلت مزامنة الموردين.' : 'Sync all failed.'),
        'error',
      );
    } finally {
      bulkBusy = false;
    }
  }

  async function handleRetryFailed(): Promise<void> {
    bulkBusy = true;
    try {
      const results = await runRetryFailedSyncs(queryClient);
      dashboard.notify(
        locale === 'ar'
          ? `تمت إعادة محاولة ${formatNumber(results.length, locale)} حساب متعثر.`
          : `Retried ${results.length} failing supplier account(s).`,
      );
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذرت إعادة المحاولة.' : 'Retry failed.'),
        'error',
      );
    } finally {
      bulkBusy = false;
    }
  }

  async function handleRevokeKey(acc: SupplierAccountSummary): Promise<void> {
    busyId = acc.id;
    try {
      await runRevokeSupplierKey(queryClient, acc.id);
      dashboard.notify(
        locale === 'ar'
          ? `تم سحب المفتاح وتعطيل حساب ${acc.account_label}.`
          : `Revoked secret key and disabled "${acc.account_label}".`,
      );
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذر سحب المفتاح.' : 'Revoke failed.'),
        'error',
      );
    } finally {
      busyId = null;
    }
  }

  async function handleResetCooldown(acc: SupplierAccountSummary): Promise<void> {
    busyId = acc.id;
    try {
      await runResetSupplierCooldown(queryClient, acc.id);
      dashboard.notify(
        locale === 'ar'
          ? `تم تصفير التهدئة لحساب ${acc.account_label}.`
          : `Cleared rate-limit cooldown for "${acc.account_label}".`,
      );
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذر تصفير التهدئة.' : 'Reset failed.'),
        'error',
      );
    } finally {
      busyId = null;
    }
  }

  async function handleDelete(acc: SupplierAccountSummary): Promise<void> {
    if (confirmDeleteId !== acc.id) {
      confirmDeleteId = acc.id;
      return;
    }
    busyId = acc.id;
    try {
      await runDeleteSupplierAccount(queryClient, acc.id);
      confirmDeleteId = null;
      dashboard.notify(
        locale === 'ar'
          ? `تم حذف حساب ${acc.account_label}.`
          : `Deleted supplier account "${acc.account_label}".`,
      );
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذر حذف الحساب.' : 'Delete failed.'),
        'error',
      );
    } finally {
      busyId = null;
    }
  }

  function refreshAll(): void {
    void Promise.all([
      overviewQuery.refetch(),
      kindsQuery.refetch(),
      accountsQuery.refetch(),
      changesQuery.refetch(),
      auditQuery.refetch(),
    ]);
  }
</script>

<section class="grid min-w-0 w-full gap-6">
  <CommerceSubnav
    activeTab="suppliers"
    {overview}
    {accessDenied}
    title={tr(m.dashboard_commerce_suppliers)}
    breadcrumbs={[
      { label: tr(m.dashboard_commerce_console), href: '/' },
      { label: tr(m.dashboard_commerce_suppliers) },
    ]}
    onRefresh={refreshAll}
    refreshing={overviewQuery.isFetching || accountsQuery.isFetching}
  />

  <!-- Compact Architectural KPI Strip (never shows misleading 0s while loading) -->
  <div class="dash-glass-panel grid grid-cols-1 gap-px overflow-hidden rounded-2xl bg-[var(--dash-hairline)] sm:grid-cols-2 lg:grid-cols-4">
    <div class="grid gap-1 bg-[var(--dash-surface)]/90 p-4">
      <span class="text-[11px] font-medium text-muted-foreground">
        {locale === 'ar' ? 'الموردون والحسابات النشطة' : 'Suppliers & Active Accounts'}
      </span>
      {#if initialKpiLoading}
        <div class="mt-1 h-7 w-28 animate-pulse rounded-md bg-muted"></div>
        <div class="mt-1 h-3.5 w-36 animate-pulse rounded bg-muted/70"></div>
      {:else if directoryError}
        <span class="text-xs font-medium text-destructive">{locale === 'ar' ? 'تعذر التحميل' : 'Unavailable'}</span>
      {:else}
        <div class="flex flex-wrap items-baseline gap-2">
          <span class="dash-nums text-2xl font-semibold tracking-tight text-foreground">
            {formatNumber(activeSupplierCount, locale)}
          </span>
          <span class="text-xs text-muted-foreground">
            {locale === 'ar'
              ? `· ${formatNumber(overview?.healthy_accounts ?? 0, locale)}/${formatNumber(overview?.enabled_accounts ?? 0, locale)} حساب سليم`
              : `· ${formatNumber(overview?.healthy_accounts ?? 0, locale)}/${formatNumber(overview?.enabled_accounts ?? 0, locale)} accounts healthy`}
          </span>
        </div>
        {#if (overview?.failing_accounts ?? 0) > 0 || (overview?.rate_limited_accounts ?? 0) > 0}
          <div class="flex flex-wrap gap-1.5 pt-0.5">
            {#if (overview?.failing_accounts ?? 0) > 0}
              <Badge variant="failure" class="text-[10px]">
                {formatNumber(overview?.failing_accounts, locale)} {locale === 'ar' ? 'متعثر' : 'failing'}
              </Badge>
            {/if}
            {#if (overview?.rate_limited_accounts ?? 0) > 0}
              <Badge variant="warning" class="text-[10px]">
                {formatNumber(overview?.rate_limited_accounts, locale)} {locale === 'ar' ? 'مهدأ' : 'rate-limited'}
              </Badge>
            {/if}
          </div>
        {/if}
      {/if}
    </div>

    <div class="grid gap-1 bg-[var(--dash-surface)]/90 p-4">
      <span class="text-[11px] font-medium text-muted-foreground">
        {locale === 'ar' ? 'إجمالي عروض الموردين' : 'Synced Supplier Offers'}
      </span>
      {#if initialKpiLoading}
        <div class="mt-1 h-7 w-28 animate-pulse rounded-md bg-muted"></div>
        <div class="mt-1 h-3.5 w-32 animate-pulse rounded bg-muted/70"></div>
      {:else if directoryError}
        <span class="text-xs font-medium text-destructive">{locale === 'ar' ? 'تعذر التحميل' : 'Unavailable'}</span>
      {:else}
        <div class="flex flex-wrap items-baseline gap-2">
          <span class="dash-nums text-2xl font-semibold tracking-tight text-foreground">
            {formatNumber(totalOffersAll, locale)}
          </span>
          <span class="text-xs text-[var(--store-verified)]">
            {formatNumber(overview?.available_offers ?? 0, locale)} {locale === 'ar' ? 'متاح' : 'available'}
          </span>
        </div>
        <span class="dash-nums text-[11px] text-muted-foreground">
          {formatNumber(totalFiniteStockAll, locale)} {locale === 'ar' ? 'وحدة مخزون' : 'stock units'}
          {#if totalOpenStockAll > 0}
            · +{formatNumber(totalOpenStockAll, locale)} {locale === 'ar' ? 'مفتوح' : 'open'}
          {/if}
          {#if (overview?.excluded_offers ?? 0) > 0}
            · {formatNumber(overview?.excluded_offers, locale)} {locale === 'ar' ? 'مستبعد' : 'excl.'}
          {/if}
        </span>
      {/if}
    </div>

    <div class="grid gap-1 bg-[var(--dash-surface)]/90 p-4">
      <span class="text-[11px] font-medium text-muted-foreground">
        {locale === 'ar' ? 'منتجات مولفيرس والتسعير' : 'Mulverse Catalog & Pricing'}
      </span>
      {#if initialKpiLoading}
        <div class="mt-1 h-7 w-24 animate-pulse rounded-md bg-muted"></div>
        <div class="mt-1 h-3.5 w-32 animate-pulse rounded bg-muted/70"></div>
      {:else if overviewQuery.isError}
        <span class="text-xs font-medium text-destructive">{locale === 'ar' ? 'تعذر التحميل' : 'Unavailable'}</span>
      {:else}
        <div class="flex flex-wrap items-baseline gap-2">
          <span class="dash-nums text-2xl font-semibold tracking-tight text-foreground">
            {formatNumber(overview?.total_products ?? 0, locale)}
          </span>
          <span class="text-xs text-muted-foreground">
            {locale === 'ar'
              ? `منتج · ${formatNumber(overview?.total_packages ?? 0, locale)} باقة`
              : `products · ${formatNumber(overview?.total_packages ?? 0, locale)} packages`}
          </span>
        </div>
        <span class="dash-nums text-[11px] text-muted-foreground">
          {formatNumber(overview?.active_pricing_rules ?? 0, locale)} {locale === 'ar' ? 'قواعد تسعير' : 'pricing rules'} ·
          {formatNumber(overview?.active_fx_rates ?? 0, locale)} {locale === 'ar' ? 'أسعار صرف' : 'FX rates'}
        </span>
      {/if}
    </div>

    <div class="grid gap-1 bg-[var(--dash-surface)]/90 p-4">
      <span class="text-[11px] font-medium text-muted-foreground">
        {locale === 'ar' ? 'التغيرات الحديثة والكتالوج المنشور' : 'Recent Changes & Publishing'}
      </span>
      {#if initialKpiLoading}
        <div class="mt-1 h-7 w-24 animate-pulse rounded-md bg-muted"></div>
        <div class="mt-1 h-3.5 w-36 animate-pulse rounded bg-muted/70"></div>
      {:else if overviewQuery.isError}
        <span class="text-xs font-medium text-destructive">{locale === 'ar' ? 'تعذر التحميل' : 'Unavailable'}</span>
      {:else}
        <div class="flex flex-wrap items-baseline gap-2">
          <span class="dash-nums text-2xl font-semibold tracking-tight text-foreground">
            {formatNumber(overview?.recent_changes_count ?? 0, locale)}
          </span>
          <span class="text-xs text-muted-foreground">
            {locale === 'ar' ? 'تغير مرصود' : 'deltas'}
          </span>
        </div>
        <span class="text-[11px] text-muted-foreground">
          {overview?.published_version
            ? (locale === 'ar'
                ? `المنشور: v${overview.published_version} · ${formatShortDate(overview.published_at, locale)}`
                : `Published v${overview.published_version} · ${formatShortDate(overview.published_at, locale)}`)
            : (locale === 'ar' ? 'المتجر العام: لا توجد نسخة منشورة بعد' : 'Public storefront: no version published yet')}
        </span>
      {/if}
    </div>
  </div>

  <!-- Supplier Directory Section -->
  <div class="grid min-w-0 gap-4">
    <div class="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
      <div class="grid min-w-0 gap-0.5">
        <h2 class="m-0 text-base font-semibold tracking-tight text-foreground">
          {tr(m.commerce_active_suppliers)}
        </h2>
        <p class="m-0 text-xs text-muted-foreground">
          {locale === 'ar'
            ? 'اختر أي مورد لفتح مساحته المستقلة واستعراض حساباته ومنتجاته وأسعاره وسجل المزامنة.'
            : 'Select any supplier to open its dedicated workspace, isolated account selector, product catalog, and sync history.'}
        </p>
      </div>

      <div class="flex min-w-0 flex-wrap items-center gap-2">
        <div class="relative w-full min-w-0 sm:w-56">
          <Search size={13} class="pointer-events-none absolute inset-y-0 start-3 my-auto text-muted-foreground" aria-hidden="true" />
          <Input
            class="h-8 w-full rounded-xl ps-8 text-xs"
            aria-label={locale === 'ar' ? 'البحث في الموردين' : 'Filter suppliers'}
            placeholder={locale === 'ar' ? 'ابحث في الموردين أو العملات...' : 'Filter suppliers or currencies...'}
            bind:value={directorySearch}
          />
        </div>

        <div class="dash-glass-pill inline-flex rounded-xl p-0.5 text-[11px]" role="group" aria-label={locale === 'ar' ? 'تصفية حالة الموردين' : 'Filter supplier status'}>
          <button
            type="button"
            class={`rounded-lg px-2.5 py-1 font-medium transition-colors ${directoryFilter === 'all' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}
            onclick={() => {
              directoryFilter = 'all';
            }}
          >
            {locale === 'ar' ? 'الكل' : 'All'}
          </button>
          <button
            type="button"
            class={`rounded-lg px-2.5 py-1 font-medium transition-colors ${directoryFilter === 'active' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}
            onclick={() => {
              directoryFilter = 'active';
            }}
          >
            {locale === 'ar' ? 'المتصلون' : 'Connected'}
          </button>
          <button
            type="button"
            class={`rounded-lg px-2.5 py-1 font-medium transition-colors ${directoryFilter === 'ready' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}
            onclick={() => {
              directoryFilter = 'ready';
            }}
          >
            {locale === 'ar' ? 'بانتظار مفتاح' : 'Ready'}
          </button>
        </div>

        <Button
          size="sm"
          variant="outline"
          class="rounded-xl"
          onclick={handleRetryFailed}
          disabled={bulkBusy || accessDenied}
          title={accessDenied ? tr(m.commerce_access_denied_help) : undefined}
        >
          <RotateCcw size={13} aria-hidden="true" />
          <span>{tr(m.commerce_retry_failed)}</span>
        </Button>

        <Button
          size="sm"
          variant="outline"
          class="rounded-xl"
          onclick={handleSyncAll}
          disabled={bulkBusy || accessDenied || accounts.length === 0}
          title={accessDenied
            ? tr(m.commerce_access_denied_help)
            : accounts.length === 0
              ? (locale === 'ar' ? 'لا توجد حسابات مضافة بعد' : 'No supplier accounts configured yet')
              : undefined}
        >
          <RefreshCw size={13} class={bulkBusy ? 'animate-spin' : ''} aria-hidden="true" />
          <span>{tr(m.commerce_sync_all)}</span>
        </Button>

        <Button
          size="sm"
          class="rounded-xl"
          onclick={() => vaultSheets?.openAdd()}
          disabled={accessDenied}
          title={accessDenied ? tr(m.commerce_access_denied_help) : undefined}
        >
          <Plus size={13} aria-hidden="true" />
          <span>{tr(m.commerce_add_account)}</span>
        </Button>
      </div>
    </div>

    {#if accountsQuery.isLoading || kindsQuery.isLoading}
      <Card>
        <CardContent class="p-6">
          <MulverseLoader
            variant="section"
            size="md"
            label={locale === 'ar' ? 'جارٍ تحميل دليل الموردين...' : 'Loading supplier directory...'}
          />
        </CardContent>
      </Card>
    {:else if directoryError}
      <Card class="border-destructive/40 bg-destructive/5">
        <CardContent class="flex flex-wrap items-center justify-between gap-3 p-5 text-xs">
          <div class="flex items-start gap-2.5">
            <AlertTriangle size={16} class="mt-0.5 shrink-0 text-destructive" aria-hidden="true" />
            <div class="grid gap-0.5">
              <strong class="text-foreground">
                {locale === 'ar' ? 'تعذر تحميل بيانات الموردين من الخادم' : 'Unable to load supplier directory'}
              </strong>
              <span class="text-muted-foreground">
                {locale === 'ar'
                  ? 'تحقق من اتصال الخادم ثم أعد المحاولة دون فقدان البيانات.'
                  : 'Check platform connectivity and try again.'}
              </span>
            </div>
          </div>
          <Button size="sm" variant="outline" onclick={refreshAll}>
            <RefreshCw size={13} aria-hidden="true" />
            <span>{tr(m.commerce_refresh)}</span>
          </Button>
        </CardContent>
      </Card>
    {:else if activeGroups.length === 0 && unconfiguredGroups.length === 0}
      <Card>
        <CardContent class="flex flex-col items-center gap-3 px-4 py-12 text-center">
          <p class="m-0 text-sm font-medium text-foreground">
            {locale === 'ar' ? 'لا يوجد موردون مطابقون للبحث الحالي.' : 'No suppliers match the current filter.'}
          </p>
          <div class="flex flex-wrap justify-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onclick={() => {
                directorySearch = '';
                directoryFilter = 'all';
              }}
            >
              {locale === 'ar' ? 'إعادة ضبط البحث' : 'Reset Filter'}
            </Button>
          </div>
        </CardContent>
      </Card>
    {:else}
      {#if activeGroups.length > 0}
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {#each activeGroups as group (group.kind)}
            {@const identity = getSupplierIdentity(group.kind)}
            <article class="dash-glass-panel group relative flex min-w-0 flex-col justify-between gap-4 overflow-hidden rounded-2xl p-4 transition-all duration-200 hover:border-[var(--dash-hairline-strong)] sm:p-5">
              <div class="grid min-w-0 gap-4">
                <!-- Supplier Header -->
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div class="flex min-w-0 flex-1 items-start gap-3">
                    <SupplierMark kind={group.kind} size="md" />
                    <div class="grid min-w-0 gap-0.5">
                      <div class="flex flex-wrap items-center gap-2">
                        <h3 class="m-0 text-[15px] font-semibold tracking-tight text-foreground">
                          {identity.name}
                        </h3>
                        <Badge variant={statusBadgeVariant(group.aggregateStatus)} class="text-[10.5px]">
                          {statusLabel(group.aggregateStatus, locale)}
                        </Badge>
                        {#if group.accounts.length > 1}
                          <Badge variant="outline" class="text-[10.5px]">
                            {formatNumber(group.accounts.length, locale)}
                            {locale === 'ar' ? 'حسابات مستقلة' : 'Independent Accounts'}
                          </Badge>
                        {/if}
                      </div>
                      <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                        <span class="truncate font-mono" dir="ltr">{identity.domain}</span>
                        <span>·</span>
                        <span class="font-mono" dir="ltr">{group.authMode}</span>
                        <span>·</span>
                        <span>{identity.regionHint[locale]}</span>
                      </div>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant="default"
                    class="shrink-0 rounded-xl"
                    onclick={() => openSupplierWorkspace(group.kind)}
                  >
                    <span>{tr(m.commerce_open_workspace)}</span>
                    <ArrowUpRight size={13} class="rtl:-scale-x-100" aria-hidden="true" />
                  </Button>
                </div>

                <!-- Supplier Operational Telemetry Strip -->
                <div class="grid grid-cols-1 gap-2.5 rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3 text-xs sm:grid-cols-3">
                  <div class="grid gap-0.5">
                    <span class="text-[10.5px] text-muted-foreground">
                      {locale === 'ar' ? 'العروض المتاحة' : 'Offers'}
                    </span>
                    <div class="dash-nums font-semibold text-foreground">
                      {formatNumber(group.totalOffers, locale)}
                      <span class="text-[11px] font-normal text-[var(--store-verified)]">
                        ({formatNumber(group.availableOffers, locale)})
                      </span>
                    </div>
                  </div>

                  <div class="grid gap-0.5">
                    <span class="text-[10.5px] text-muted-foreground">
                      {locale === 'ar' ? 'المخزون المتوفر' : 'Available Stock'}
                    </span>
                    <div class="dash-nums font-semibold text-foreground">
                      {formatNumber(group.finiteStockTotal, locale)}
                      {#if group.nonFiniteOpenCount > 0}
                        <span class="text-[11px] font-normal text-muted-foreground">
                          +{formatNumber(group.nonFiniteOpenCount, locale)}
                        </span>
                      {/if}
                    </div>
                  </div>

                  <div class="grid gap-0.5">
                    <span class="text-[10.5px] text-muted-foreground">
                      {locale === 'ar' ? 'الاستجابة وآخر نجاح' : 'Response & Last Sync'}
                    </span>
                    <div class="dash-nums flex items-center gap-1 font-medium text-foreground">
                      <Clock size={11} class="shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span class="truncate">
                        {formatLatency(group.avgLatencyMs, locale)}
                      </span>
                    </div>
                    <span class="dash-nums truncate text-[10px] text-muted-foreground">
                      {formatShortDate(group.latestSuccessAt, locale)}
                    </span>
                  </div>
                </div>

                <!-- Independent Account Ledger (never merging balances/credentials/offers) -->
                <div class="grid min-w-0 gap-1.5">
                  <div class="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-medium text-muted-foreground">
                    <span>
                      {group.accounts.length > 1
                        ? (locale === 'ar' ? 'الحسابات المستقلة والأرصدة المنفصلة' : 'Independent Accounts & Isolated Balances')
                        : (locale === 'ar' ? 'حساب المورّد والرصيد' : 'Supplier Account & Balance')}
                    </span>
                    <span class="font-mono" dir="ltr">
                      {group.currencies.join(' · ') || '—'}
                    </span>
                  </div>

                  <div class="grid gap-1.5">
                    {#each group.accounts as acc (acc.id)}
                      <button
                        type="button"
                        class="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--dash-hairline)] bg-background/60 px-3 py-2 text-start text-xs transition-colors hover:border-[var(--dash-hairline-strong)] hover:bg-[var(--dash-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onclick={() => openSupplierWorkspace(group.kind, acc.id)}
                      >
                        <div class="flex min-w-0 items-center gap-2">
                          <span
                            class={`size-2 shrink-0 rounded-full ${
                              acc.connection_status === 'healthy'
                                ? 'bg-[var(--store-verified)]'
                                : acc.connection_status === 'error'
                                  ? 'bg-destructive'
                                  : 'bg-[var(--store-signal)]'
                            }`}
                            aria-hidden="true"
                          ></span>
                          <span class="truncate font-medium text-foreground">{acc.account_label}</span>
                          {#if acc.api_key_hint}
                            <code class="hidden font-mono text-[10px] text-muted-foreground sm:inline" dir="ltr">
                              {acc.api_key_hint}
                            </code>
                          {/if}
                        </div>

                        <div class="flex shrink-0 items-center gap-3 text-[11px]">
                          <span class="dash-nums text-muted-foreground">
                            {formatNumber(acc.product_count, locale)} {locale === 'ar' ? 'عرض' : 'offers'}
                          </span>
                          <span class="dash-nums font-mono font-semibold text-foreground" dir="ltr">
                            {acc.wallet_balance != null
                              ? `${acc.wallet_balance} ${acc.wallet_currency ?? acc.default_currency}`
                              : `— ${acc.default_currency}`}
                          </span>
                        </div>
                      </button>
                    {/each}
                  </div>
                </div>
              </div>

              {#if group.hasErrors}
                <div class="flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/5 px-2.5 py-1.5 text-[11px] text-destructive">
                  <AlertTriangle size={12} class="shrink-0" aria-hidden="true" />
                  <span class="truncate">
                    {group.accounts.find((a) => a.last_error)?.last_error}
                  </span>
                </div>
              {/if}
            </article>
          {/each}
        </div>
      {/if}

      <!-- Approved Candidates Ready for Credentials -->
      {#if unconfiguredGroups.length > 0}
        <div class="grid min-w-0 gap-3 pt-1">
          <div class="flex items-center justify-between">
            <h3 class="m-0 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {tr(m.commerce_ready_to_connect)} ({formatNumber(unconfiguredGroups.length, locale)})
            </h3>
          </div>
          <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
            {#each unconfiguredGroups as group (group.kind)}
              {@const identity = getSupplierIdentity(group.kind)}
              <div class="dash-glass-panel flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border-dashed px-4 py-3.5">
                <div class="flex min-w-0 flex-1 items-center gap-3">
                  <SupplierMark kind={group.kind} size="sm" />
                  <div class="grid min-w-0 gap-0.5">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="text-sm font-semibold text-foreground">{identity.name}</span>
                      <Badge variant="secondary" class="text-[10px]">
                        {locale === 'ar' ? 'بانتظار مفتاح API' : 'Awaiting Credentials'}
                      </Badge>
                    </div>
                    <span class="truncate text-[11px] text-muted-foreground">
                      {identity.summary[locale]}
                    </span>
                    <span class="truncate font-mono text-[10.5px] text-muted-foreground" dir="ltr">
                      {group.defaultBaseUrl} · {group.authMode}
                    </span>
                  </div>
                </div>
                <Button
                  size="xs"
                  variant="outline"
                  class="rounded-xl"
                  disabled={accessDenied}
                  title={accessDenied ? tr(m.commerce_access_denied_help) : undefined}
                  onclick={() => vaultSheets?.openAdd(group.kind)}
                >
                  <Plus size={12} aria-hidden="true" />
                  <span>{locale === 'ar' ? 'إضافة حساب ومفتاح' : 'Configure Account'}</span>
                </Button>
              </div>
            {/each}
          </div>
        </div>
      {/if}
    {/if}
  </div>

  <!-- Vault Management, Offer Deltas & Security Audit Tabs -->
  <Tabs value="accounts" class="grid min-w-0 gap-3">
    <TabsList class="scrollbar-hidden max-w-full overflow-x-auto sm:w-fit">
      <TabsTrigger value="accounts">
        {tr(m.commerce_accounts_title)} ({formatNumber(accounts.length, locale)})
      </TabsTrigger>
      <TabsTrigger value="changes">
        {tr(m.commerce_offer_changes_title)} ({formatNumber(changes.length, locale)})
      </TabsTrigger>
      <TabsTrigger value="audit">
        {tr(m.commerce_audit_title)} ({formatNumber(auditEvents.length, locale)})
      </TabsTrigger>
    </TabsList>

    <!-- Vault Account Controls Ledger -->
    <TabsContent value="accounts" class="min-w-0">
      <Card>
        <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-[var(--dash-hairline)] px-4 py-3.5 sm:px-5">
          <div class="flex items-center gap-2">
            <KeyRound size={15} class="text-foreground" aria-hidden="true" />
            <CardTitle class="text-sm font-semibold">{tr(m.commerce_accounts_title)}</CardTitle>
          </div>
          <Button size="xs" variant="outline" onclick={() => vaultSheets?.openAdd()} disabled={accessDenied}>
            <Plus size={12} aria-hidden="true" />
            <span>{tr(m.commerce_add_account)}</span>
          </Button>
        </CardHeader>
        <CardContent class="p-0">
          {#if accountsQuery.isLoading}
            <div class="p-6">
              <MulverseLoader variant="section" size="sm" label={locale === 'ar' ? 'جارٍ تحميل حسابات الموردين...' : 'Loading supplier accounts...'} />
            </div>
          {:else if accounts.length === 0}
            <div class="flex flex-col items-center gap-3 px-5 py-8 text-center">
              <p class="m-0 text-xs text-muted-foreground">
                {locale === 'ar' ? 'لم تُضف أي حسابات موردين بعد.' : 'No supplier accounts configured yet.'}
              </p>
              <Button size="xs" variant="outline" onclick={() => vaultSheets?.openAdd()} disabled={accessDenied}>
                <Plus size={12} aria-hidden="true" />
                <span>{tr(m.commerce_add_account)}</span>
              </Button>
            </div>
          {:else}
            <div class="divide-y divide-[var(--dash-hairline)]">
              {#each accounts as acc (acc.id)}
                {@const isBusy = busyId === acc.id || bulkBusy}
                {@const identity = getSupplierIdentity(acc.supplier_kind)}
                <div class="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-foreground/[0.02] sm:px-5 lg:flex-row lg:items-center lg:justify-between">
                  <div class="grid min-w-0 gap-1.5">
                    <div class="flex flex-wrap items-center gap-2">
                      <SupplierMark kind={acc.supplier_kind} size="xs" />
                      <button
                        type="button"
                        class="text-start text-sm font-semibold text-foreground hover:underline"
                        onclick={() => openSupplierWorkspace(acc.supplier_kind, acc.id)}
                      >
                        {acc.account_label}
                      </button>
                      <Badge variant="outline" class="text-[10.5px]">{identity.name}</Badge>
                      <Badge variant={statusBadgeVariant(acc.connection_status)} class="text-[10.5px]">
                        {statusLabel(acc.connection_status, locale)}
                      </Badge>
                      {#if !acc.enabled}
                        <Badge variant="secondary" class="text-[10.5px]">
                          {locale === 'ar' ? 'معطّل' : 'Disabled'}
                        </Badge>
                      {/if}
                      {#if acc.has_api_key}
                        <Badge variant="outline" class="font-mono text-[10.5px]" dir="ltr">
                          {acc.api_key_hint ?? '••••'} · v{acc.encryption_key_version}
                        </Badge>
                      {:else}
                        <Badge variant="warning" class="text-[10.5px]">
                          {locale === 'ar' ? 'بدون مفتاح' : 'No Key'}
                        </Badge>
                      {/if}
                    </div>

                    <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
                      <span class="max-w-full truncate font-mono text-[11px] sm:max-w-[260px]" dir="ltr">{acc.base_url}</span>
                      <span>
                        {locale === 'ar' ? 'الرصيد:' : 'Balance:'}
                        <strong class="dash-nums ms-1 font-mono text-foreground" dir="ltr">
                          {acc.wallet_balance != null ? `${acc.wallet_balance} ${acc.wallet_currency ?? ''}` : '—'}
                        </strong>
                      </span>
                      <span>
                        {locale === 'ar' ? 'العروض:' : 'Offers:'}
                        <strong class="dash-nums ms-1 font-mono text-foreground">{formatNumber(acc.product_count, locale)}</strong>
                        ({formatNumber(acc.available_product_count, locale)})
                      </span>
                      <span class="dash-nums">
                        {formatLatency(acc.last_latency_ms, locale)} · {formatShortDate(acc.last_success_at, locale)}
                      </span>
                    </div>

                    {#if acc.last_error}
                      <div class="flex items-start gap-1.5 rounded-lg border border-destructive/30 bg-destructive/5 px-2.5 py-1.5 text-[11px] text-destructive">
                        <AlertTriangle size={12} class="mt-0.5 shrink-0" aria-hidden="true" />
                        <span class="break-words">{acc.last_error}</span>
                      </div>
                    {/if}
                    {#if acc.rate_limit_until && new Date(acc.rate_limit_until) > new Date()}
                      <div class="flex flex-wrap items-center gap-2 text-[11px] text-amber-600 dark:text-amber-400">
                        <span>
                          {locale === 'ar'
                            ? `حد معدل حتى ${formatShortDate(acc.rate_limit_until, locale)}`
                            : `Rate limit cooldown until ${formatShortDate(acc.rate_limit_until, locale)}`}
                        </span>
                        <Button size="xs" variant="outline" onclick={() => handleResetCooldown(acc)} disabled={isBusy}>
                          {tr(m.commerce_reset_cooldown)}
                        </Button>
                      </div>
                    {/if}
                  </div>

                  <div class="flex shrink-0 flex-wrap items-center gap-1.5">
                    <Button
                      size="xs"
                      variant="default"
                      onclick={() => handleSyncOne(acc)}
                      disabled={isBusy || !acc.has_api_key}
                      title={!acc.has_api_key
                        ? (locale === 'ar' ? 'أضف مفتاح API أولاً لتفعيل المزامنة' : 'Set an API key first to enable syncing')
                        : undefined}
                    >
                      <RefreshCw size={12} class={isBusy ? 'animate-spin' : ''} aria-hidden="true" />
                      <span>{tr(m.commerce_sync_now)}</span>
                    </Button>
                    <Button size="xs" variant="outline" onclick={() => vaultSheets?.openRotateKey(acc)} disabled={isBusy}>
                      <KeyRound size={12} aria-hidden="true" />
                      <span>{tr(m.commerce_rotate_key)}</span>
                    </Button>
                    <Button size="xs" variant="outline" onclick={() => vaultSheets?.openEdit(acc)} disabled={isBusy}>
                      <Edit3 size={12} aria-hidden="true" />
                      <span>{tr(m.commerce_edit_account)}</span>
                    </Button>
                    <Button size="xs" variant="outline" onclick={() => vaultSheets?.openSnapshots(acc)}>
                      <History size={12} aria-hidden="true" />
                      <span>{tr(m.commerce_view_snapshots)}</span>
                    </Button>
                    {#if acc.has_api_key}
                      <Button
                        size="xs"
                        variant="outline"
                        aria-label={tr(m.commerce_revoke_key)}
                        title={tr(m.commerce_revoke_key)}
                        onclick={() => handleRevokeKey(acc)}
                        disabled={isBusy}
                      >
                        <ShieldOff size={12} />
                      </Button>
                    {/if}
                    <Button
                      size="xs"
                      variant={confirmDeleteId === acc.id ? 'destructive' : 'ghost'}
                      aria-label={locale === 'ar' ? `حذف حساب ${acc.account_label}` : `Delete ${acc.account_label}`}
                      title={locale === 'ar' ? 'حذف الحساب' : 'Delete account'}
                      onclick={() => handleDelete(acc)}
                      disabled={isBusy}
                    >
                      <Trash2 size={12} />
                      {#if confirmDeleteId === acc.id}
                        <span>{locale === 'ar' ? 'تأكيد؟' : 'Confirm'}</span>
                      {/if}
                    </Button>
                  </div>
                </div>
              {/each}
            </div>
          {/if}
        </CardContent>
      </Card>
    </TabsContent>

    <!-- Offer Changes Feed -->
    <TabsContent value="changes" class="min-w-0">
      <Card>
        <CardContent class="p-0">
          {#if changesQuery.isLoading}
            <div class="p-6">
              <MulverseLoader variant="section" size="sm" label={locale === 'ar' ? 'جارٍ تحميل التغيرات...' : 'Loading deltas...'} />
            </div>
          {:else if changes.length === 0}
            <p class="m-0 px-5 py-8 text-center text-xs text-muted-foreground">
              {locale === 'ar' ? 'لا توجد تغيرات مسجلة في الأسعار أو التوفر بعد.' : 'No price or stock changes recorded yet.'}
            </p>
          {:else}
            <div class="divide-y divide-[var(--dash-hairline)]">
              {#each changes.slice(0, 40) as ch (ch.id)}
                <div class="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs">
                  <div class="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={ch.change_kind === 'removed' ? 'failure' : ch.change_kind === 'created' || ch.change_kind === 'restored' ? 'success' : 'warning'}
                      class="text-[10.5px]"
                    >
                      {changeKindLabel(ch.change_kind, locale)}
                    </Badge>
                    <span class="font-mono text-[11px] font-medium text-foreground" dir="ltr">
                      #{ch.external_product_id}
                    </span>
                    {#if ch.previous_cost || ch.new_cost}
                      <span class="dash-nums font-mono text-[11px] text-muted-foreground" dir="ltr">
                        {ch.previous_cost ?? '—'} → <strong class="text-foreground">{ch.new_cost ?? '—'} {ch.currency}</strong>
                      </span>
                    {/if}
                  </div>
                  <span class="dash-nums text-[11px] text-muted-foreground">
                    {formatShortDate(ch.detected_at, locale)}
                  </span>
                </div>
              {/each}
            </div>
          {/if}
        </CardContent>
      </Card>
    </TabsContent>

    <!-- Audit Log -->
    <TabsContent value="audit" class="min-w-0">
      <Card>
        <CardContent class="p-0">
          {#if auditQuery.isLoading}
            <div class="p-6">
              <MulverseLoader variant="section" size="sm" label={locale === 'ar' ? 'جارٍ تحميل سجل التدقيق...' : 'Loading audit log...'} />
            </div>
          {:else if auditEvents.length === 0}
            <p class="m-0 px-5 py-8 text-center text-xs text-muted-foreground">
              {locale === 'ar' ? 'لا توجد أحداث تدقيق بعد.' : 'No commerce audit events recorded yet.'}
            </p>
          {:else}
            <div class="divide-y divide-[var(--dash-hairline)]">
              {#each auditEvents.slice(0, 40) as ev (ev.id)}
                <div class="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs">
                  <div class="flex flex-wrap items-center gap-2">
                    <Activity size={13} class="text-muted-foreground" aria-hidden="true" />
                    <span class="font-mono text-[11px] font-semibold text-foreground" dir="ltr">{ev.action}</span>
                    <span class="text-muted-foreground">· {ev.resource_type}</span>
                    {#if ev.actor_type}
                      <span class="text-muted-foreground">({ev.actor_type})</span>
                    {/if}
                  </div>
                  <span class="dash-nums text-[11px] text-muted-foreground">
                    {formatShortDate(ev.timestamp, locale)}
                  </span>
                </div>
              {/each}
            </div>
          {/if}
        </CardContent>
      </Card>
    </TabsContent>
  </Tabs>
</section>

<AccountVaultSheets bind:this={vaultSheets} {kinds} />
