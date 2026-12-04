<script lang="ts">
  import { goto, replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import { getContext } from 'svelte';
  import { createQuery, useQueryClient } from '@tanstack/svelte-query';
  import {
    AlertTriangle,
    ArrowLeft,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    Clock,
    Edit3,
    Eye,
    GitCompareArrows,
    History,
    KeyRound,
    Layers,
    Package,
    Plus,
    RefreshCw,
    Search,
    ShieldCheck,
    ShieldOff,
    Sparkles,
    Wallet,
  } from '@lucide/svelte';
  import type {
    ActivationMode,
    OfferClassification,
    SupplierAccountSummary,
    SupplierKind,
    SupplierOfferAdminDto,
  } from '@mulverse/sdk';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Link } from '@mulverse/ui/components/ui/link';
  import { Tabs, TabsContent, TabsList, TabsTrigger } from '@mulverse/ui/components/ui/tabs';
  import MulverseLoader from '#lib/components/mulverse-loader.svelte';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import {
    accountSnapshotsQueryOptions,
    commerceOffersQueryOptions,
    commerceOverviewQueryOptions,
    isCommerceForbidden,
    offerChangesQueryOptions,
    runResetSupplierCooldown,
    runRevokeSupplierKey,
    runSyncSupplierAccount,
    supplierAccountsQueryOptions,
    supplierKindsQueryOptions,
  } from '#lib/commerce-queries.js';
  import { m } from '#lib/paraglide/messages.js';
  import AccountVaultSheets from './account-vault-sheets.svelte';
  import BrandMark from './brand-mark.svelte';
  import CommerceSubnav from './commerce-subnav.svelte';
  import OfferDetailSheet from './offer-detail-sheet.svelte';
  import SupplierMark from './supplier-mark.svelte';
  import {
    activationLabel,
    authModeLabel,
    changeKindLabel,
    classificationBadgeVariant,
    classificationLabel,
    deliveryModeLabel,
    formatDurationText,
    formatFullDate,
    formatLatency,
    formatNumber,
    formatPriceAmount,
    formatShortDate,
    formatStockSummary,
    formatWarrantyBadge,
    getSupplierIdentity,
    numericCost,
    readRememberedSupplierAccount,
    rememberSupplierAccount,
    statusBadgeVariant,
    statusLabel,
    SUPPLIER_ORDER,
  } from './commerce-utils.js';

  type Props = {
    supplierKind: SupplierKind;
  };

  let { supplierKind }: Props = $props();

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const queryClient = useQueryClient();
  const locale = $derived(dashboard.state.locale.current);
  const darkTheme = $derived(dashboard.state.darkTheme);

  function tr(fn: () => string): string {
    void locale;
    return fn();
  }

  const overviewQuery = createQuery(() => commerceOverviewQueryOptions());
  const kindsQuery = createQuery(() => supplierKindsQueryOptions());
  const accountsQuery = createQuery(() => supplierAccountsQueryOptions());

  const overview = $derived(overviewQuery.data);
  const kinds = $derived(kindsQuery.data ?? []);
  const allAccounts = $derived(accountsQuery.data ?? []);

  const supplierIdentity = $derived(getSupplierIdentity(supplierKind));
  const supplierMeta = $derived(kinds.find((k) => k.supplier_kind === supplierKind));

  // Accounts belonging ONLY to this supplier
  const supplierAccounts = $derived(
    allAccounts
      .filter((a) => a.supplier_kind === supplierKind)
      .sort((a, b) => a.account_label.localeCompare(b.account_label)),
  );

  // Fast switcher suppliers (all suppliers with at least 1 configured account, in canonical order)
  const switcherSuppliers = $derived.by(() => {
    const grouped = new Map<SupplierKind, SupplierAccountSummary[]>();
    for (const acc of allAccounts) {
      const list = grouped.get(acc.supplier_kind) ?? [];
      list.push(acc);
      grouped.set(acc.supplier_kind, list);
    }
    return SUPPLIER_ORDER.filter((k) => grouped.has(k) || k === supplierKind).map((k) => {
      const accs = grouped.get(k) ?? [];
      return {
        kind: k,
        identity: getSupplierIdentity(k),
        accountCount: accs.length,
        offerCount: accs.reduce((s, a) => s + a.product_count, 0),
        healthy: accs.length > 0 && accs.every((a) => a.connection_status === 'healthy'),
        hasError: accs.some((a) => a.connection_status === 'error'),
      };
    });
  });

  // Stable account & section selection (prevents unexpected reset of Account 2 / Account 3)
  let activeSection = $state<'overview' | 'products' | 'sync'>('products');
  let selectedAccountId = $state('');
  let initializedForSupplier = $state<SupplierKind | null>(null);
  let lastExternalUrlAccount = $state('');
  let lastExternalUrlTab = $state('');

  $effect(() => {
    const currentKind = supplierKind;
    if (initializedForSupplier !== currentKind) {
      initializedForSupplier = currentKind;
      lastExternalUrlAccount = '';
      lastExternalUrlTab = '';
      selectedAccountId = '';
    }

    const urlTab = page.url.searchParams.get('tab') ?? '';
    if (
      urlTab !== lastExternalUrlTab
      && (urlTab === 'overview' || urlTab === 'products' || urlTab === 'sync')
    ) {
      lastExternalUrlTab = urlTab;
      activeSection = urlTab;
    }

    if (supplierAccounts.length === 0) return;

    const urlAcc = page.url.searchParams.get('account') ?? '';
    if (urlAcc && urlAcc !== lastExternalUrlAccount && supplierAccounts.some((a) => a.id === urlAcc)) {
      lastExternalUrlAccount = urlAcc;
      selectedAccountId = urlAcc;
      rememberSupplierAccount(currentKind, urlAcc);
      return;
    }

    if (!selectedAccountId || !supplierAccounts.some((a) => a.id === selectedAccountId)) {
      const remembered = readRememberedSupplierAccount(currentKind);
      const fallback =
        (remembered && supplierAccounts.some((a) => a.id === remembered) ? remembered : '')
        || supplierAccounts[0].id;
      selectedAccountId = fallback;
      rememberSupplierAccount(currentKind, fallback);
    }
  });

  const selectedAccount = $derived(
    supplierAccounts.find((a) => a.id === selectedAccountId) ?? supplierAccounts[0] ?? null,
  );

  // Queries scoped strictly to the selected supplier account (never mixing accounts!)
  const offersQuery = createQuery(() => ({
    ...commerceOffersQueryOptions({
      accountId: selectedAccount?.id || undefined,
      includeExcluded: true,
      limit: 5000,
    }),
    enabled: Boolean(selectedAccount?.id),
  }));

  const snapshotsQuery = createQuery(() =>
    accountSnapshotsQueryOptions(selectedAccount?.id ?? ''),
  );

  const changesQuery = createQuery(() => ({
    ...offerChangesQueryOptions(selectedAccount?.id || undefined),
    enabled: Boolean(selectedAccount?.id),
  }));

  const accountOffers = $derived(offersQuery.data ?? []);
  const accountSnapshots = $derived(snapshotsQuery.data ?? []);
  const accountChanges = $derived(changesQuery.data ?? []);

  const accessDenied = $derived(
    isCommerceForbidden(overviewQuery.error)
      || isCommerceForbidden(accountsQuery.error)
      || isCommerceForbidden(offersQuery.error),
  );

  // Explorer filters with debounce + bounded pagination
  let searchInput = $state('');
  let searchText = $state('');
  let availabilityFilter = $state<'all' | 'available' | 'out_of_stock' | 'excluded'>('all');
  let currencyFilter = $state('');
  let classificationFilter = $state<OfferClassification | ''>('');
  let activationFilter = $state<ActivationMode | ''>('');
  let sortBy = $state<'name_asc' | 'price_asc' | 'price_desc' | 'stock_desc' | 'updated_desc'>('name_asc');
  let currentPage = $state(1);
  let pageSize = $state(25);

  $effect(() => {
    const raw = searchInput;
    const handle = setTimeout(() => {
      searchText = raw;
    }, 150);
    return () => clearTimeout(handle);
  });

  let previousFilterAccountId = $state('');
  $effect(() => {
    const id = selectedAccount?.id ?? '';
    if (id && id !== previousFilterAccountId) {
      previousFilterAccountId = id;
      searchInput = '';
      searchText = '';
      availabilityFilter = 'all';
      currencyFilter = '';
      classificationFilter = '';
      activationFilter = '';
      currentPage = 1;
    }
  });

  $effect(() => {
    searchText;
    availabilityFilter;
    currencyFilter;
    classificationFilter;
    activationFilter;
    sortBy;
    pageSize;
    currentPage = 1;
  });

  const availableCurrencies = $derived(
    [...new Set(accountOffers.map((i) => i.offer.wholesale_currency))].sort(),
  );

  const availableActivations = $derived(
    [...new Set(accountOffers.map((i) => i.offer.activation_mode))].sort() as ActivationMode[],
  );

  const brandBreakdown = $derived.by(() => {
    const counts = new Map<string, number>();
    for (const item of accountOffers) {
      if (item.offer.is_excluded) continue;
      if (item.suggested_brand_slug) {
        counts.set(item.suggested_brand_slug, (counts.get(item.suggested_brand_slug) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
  });

  const priceStats = $derived.by(() => {
    const byCurrency = new Map<string, { min: number; max: number; count: number }>();
    for (const item of accountOffers) {
      if (item.offer.is_excluded) continue;
      const n = numericCost(item.offer.wholesale_cost);
      if (!Number.isFinite(n)) continue;
      const cur = item.offer.wholesale_currency;
      const entry = byCurrency.get(cur) ?? { min: n, max: n, count: 0 };
      entry.min = Math.min(entry.min, n);
      entry.max = Math.max(entry.max, n);
      entry.count += 1;
      byCurrency.set(cur, entry);
    }
    return [...byCurrency.entries()];
  });

  const filteredOffers = $derived.by(() => {
    const q = searchText.trim().toLowerCase();
    const list = accountOffers.filter((item) => {
      const o = item.offer;
      if (availabilityFilter === 'available' && (!o.is_available || o.is_excluded)) return false;
      if (availabilityFilter === 'out_of_stock' && (o.is_available || o.is_excluded)) return false;
      if (availabilityFilter === 'excluded' && !o.is_excluded) return false;
      if (currencyFilter && o.wholesale_currency !== currencyFilter) return false;
      if (classificationFilter && o.product_classification !== classificationFilter) return false;
      if (activationFilter && o.activation_mode !== activationFilter) return false;
      if (q) {
        const hay = `${o.name} ${o.external_product_id} ${o.description ?? ''} ${o.category_hint ?? ''} ${item.suggested_brand_slug ?? ''} ${o.warranty_summary ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'price_asc':
          return numericCost(a.offer.wholesale_cost) - numericCost(b.offer.wholesale_cost);
        case 'price_desc':
          return numericCost(b.offer.wholesale_cost) - numericCost(a.offer.wholesale_cost);
        case 'stock_desc': {
          const sa = a.offer.is_available ? (a.offer.stock_quantity ?? 1_000_000) : -1;
          const sb = b.offer.is_available ? (b.offer.stock_quantity ?? 1_000_000) : -1;
          return sb - sa;
        }
        case 'updated_desc':
          return b.offer.last_seen_at.localeCompare(a.offer.last_seen_at);
        default:
          return a.offer.name.localeCompare(b.offer.name);
      }
    });
  });

  const totalPages = $derived(Math.max(1, Math.ceil(filteredOffers.length / pageSize)));
  const pagedOffers = $derived(
    filteredOffers.slice((currentPage - 1) * pageSize, currentPage * pageSize),
  );

  const hasActiveFilters = $derived(
    Boolean(
      searchInput.trim()
      || searchText.trim()
      || availabilityFilter !== 'all'
      || currencyFilter
      || classificationFilter
      || activationFilter,
    ),
  );

  // Detail & Vault sheet controls
  let detailOffer = $state<SupplierOfferAdminDto | null>(null);
  let detailOpen = $state(false);
  let vaultSheets: AccountVaultSheets | undefined = $state();
  let busySync = $state(false);

  function openOfferDetails(item: SupplierOfferAdminDto): void {
    detailOffer = item;
    detailOpen = true;
  }

  function syncUrlState(accountId: string, tab: 'overview' | 'products' | 'sync'): void {
    const next = new URL(page.url.href);
    if (accountId) next.searchParams.set('account', accountId);
    next.searchParams.set('tab', tab);
    replaceState(`${next.pathname}${next.search}`, page.state);
  }

  function selectAccount(id: string): void {
    selectedAccountId = id;
    lastExternalUrlAccount = id;
    rememberSupplierAccount(supplierKind, id);
    syncUrlState(id, activeSection);
  }

  function selectSection(nextTab: string): void {
    if (nextTab !== 'overview' && nextTab !== 'products' && nextTab !== 'sync') return;
    activeSection = nextTab;
    lastExternalUrlTab = nextTab;
    syncUrlState(selectedAccount?.id ?? selectedAccountId, nextTab);
  }

  function switchSupplier(nextKind: SupplierKind): void {
    if (nextKind === supplierKind) return;
    const params = new URLSearchParams();
    params.set('tab', activeSection);
    const remembered = readRememberedSupplierAccount(nextKind);
    if (remembered) params.set('account', remembered);
    void goto(`/commerce/suppliers/${encodeURIComponent(nextKind)}?${params.toString()}`);
  }

  function clearFilters(): void {
    searchInput = '';
    searchText = '';
    availabilityFilter = 'all';
    currencyFilter = '';
    classificationFilter = '';
    activationFilter = '';
  }

  async function handleSyncSelected(): Promise<void> {
    if (!selectedAccount) return;
    busySync = true;
    try {
      const res = await runSyncSupplierAccount(queryClient, selectedAccount.id, true);
      if (res.error) {
        dashboard.notify(`${selectedAccount.account_label}: ${res.error}`, 'error');
      } else {
        dashboard.notify(
          locale === 'ar'
            ? `تمت مزامنة ${selectedAccount.account_label}: ${formatNumber(res.product_count ?? 0, locale)} عرض (${formatLatency(res.latency_ms, locale)})`
            : `Synced ${selectedAccount.account_label}: ${formatNumber(res.product_count ?? 0, locale)} offers (${formatLatency(res.latency_ms, locale)}).`,
        );
      }
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'فشلت المزامنة.' : 'Sync failed.'),
        'error',
      );
    } finally {
      busySync = false;
    }
  }

  async function handleResetCooldown(): Promise<void> {
    if (!selectedAccount) return;
    busySync = true;
    try {
      await runResetSupplierCooldown(queryClient, selectedAccount.id);
      dashboard.notify(locale === 'ar' ? 'تم تصفير التهدئة المؤقتة.' : 'Cooldown cleared.');
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذر تصفير التهدئة.' : 'Reset failed.'),
        'error',
      );
    } finally {
      busySync = false;
    }
  }

  async function handleRevokeKey(): Promise<void> {
    if (!selectedAccount) return;
    busySync = true;
    try {
      await runRevokeSupplierKey(queryClient, selectedAccount.id);
      dashboard.notify(locale === 'ar' ? 'تم سحب المفتاح وتعطيل الحساب.' : 'Key revoked and account disabled.');
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذر سحب المفتاح.' : 'Revoke failed.'),
        'error',
      );
    } finally {
      busySync = false;
    }
  }

  function refreshAll(): void {
    void Promise.all([
      overviewQuery.refetch(),
      kindsQuery.refetch(),
      accountsQuery.refetch(),
      offersQuery.refetch(),
      snapshotsQuery.refetch(),
      changesQuery.refetch(),
    ]);
  }
</script>

<section class="grid min-w-0 w-full gap-5">
  <CommerceSubnav
    activeTab="suppliers"
    {overview}
    {accessDenied}
    title={supplierIdentity.name}
    subtitle={supplierIdentity.summary[locale]}
    breadcrumbs={[
      { label: tr(m.dashboard_commerce_console), href: '/commerce' },
      { label: tr(m.dashboard_commerce_suppliers), href: '/commerce' },
      { label: supplierIdentity.name },
    ]}
    onRefresh={refreshAll}
    refreshing={accountsQuery.isFetching || offersQuery.isFetching || snapshotsQuery.isFetching}
  />

  <!-- Responsive Fast Supplier Switcher -->
  <div class="dash-glass-panel flex min-w-0 flex-col gap-2 rounded-2xl p-2.5">
    <!-- Mobile Compact Selector (< sm) — zero clipped horizontal strip -->
    <div class="flex min-w-0 items-center gap-2 sm:hidden">
      <Link
        href="/commerce"
        aria-label={tr(m.commerce_all_suppliers)}
        class="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] px-2.5 text-xs font-medium text-foreground no-underline hover:no-underline"
      >
        <ArrowLeft size={13} class="rtl:rotate-180" aria-hidden="true" />
        <span>{locale === 'ar' ? 'الدليل' : 'Directory'}</span>
      </Link>
      <select
        aria-label={tr(m.commerce_switch_supplier)}
        class="h-8 min-w-0 flex-1 rounded-xl border border-input bg-background px-2.5 text-xs font-medium text-foreground"
        value={supplierKind}
        onchange={(e) => switchSupplier(e.currentTarget.value as SupplierKind)}
      >
        {#each switcherSuppliers as sw (sw.kind)}
          <option value={sw.kind}>
            {sw.identity.name} ({formatNumber(sw.offerCount, locale)})
          </option>
        {/each}
      </select>
    </div>

    <!-- Wrapping Full Supplier Pill Switcher (sm+) -->
    <div class="hidden flex-wrap items-center gap-1.5 sm:flex" role="navigation" aria-label={tr(m.commerce_switch_supplier)}>
      <Link
        href="/commerce"
        class="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted-foreground no-underline transition-colors hover:bg-foreground/[0.06] hover:text-foreground hover:no-underline"
      >
        <ArrowLeft size={13} class="rtl:rotate-180" aria-hidden="true" />
        <span>{tr(m.commerce_all_suppliers)}</span>
      </Link>
      <span class="h-4 w-px shrink-0 bg-[var(--dash-hairline-strong)]" aria-hidden="true"></span>
      {#each switcherSuppliers as sw (sw.kind)}
        {@const active = sw.kind === supplierKind}
        <button
          type="button"
          aria-current={active ? 'page' : undefined}
          class={`inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all ${
            active
              ? 'bg-foreground text-background shadow-xs'
              : 'text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground'
          }`}
          onclick={() => switchSupplier(sw.kind)}
        >
          <SupplierMark kind={sw.kind} size="xs" />
          <span>{sw.identity.name}</span>
          <span
            class={`dash-nums rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
              active ? 'bg-background/15 text-background' : 'bg-foreground/[0.06] text-muted-foreground'
            }`}
          >
            {formatNumber(sw.offerCount, locale)}
          </span>
        </button>
      {/each}
    </div>
  </div>

  <!-- Supplier Identity & Multi-Account Isolation Header -->
  <Card>
    <CardContent class="grid min-w-0 gap-4 p-4 sm:p-5">
      <div class="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-start lg:justify-between">
        <div class="flex min-w-0 flex-1 items-start gap-3.5">
          <SupplierMark kind={supplierKind} size="lg" />
          <div class="grid min-w-0 gap-1">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="m-0 text-lg font-semibold tracking-tight text-foreground">
                {supplierIdentity.name}
              </h2>
              {#if accountsQuery.isLoading && !selectedAccount}
                <div class="h-5 w-20 animate-pulse rounded-full bg-muted"></div>
              {:else if selectedAccount}
                <Badge variant={statusBadgeVariant(selectedAccount.connection_status)} class="text-[11px]">
                  {statusLabel(selectedAccount.connection_status, locale)}
                </Badge>
              {:else}
                <Badge variant="secondary" class="text-[11px]">
                  {locale === 'ar' ? 'غير مهيأ بعد' : 'Not Configured'}
                </Badge>
              {/if}
              <Badge variant="outline" class="font-mono text-[10.5px]" dir="ltr">
                {selectedAccount ? authModeLabel(selectedAccount.auth_mode) : (supplierMeta ? authModeLabel(supplierMeta.default_auth_mode) : '—')}
              </Badge>
            </div>
            <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
              <span class="max-w-full truncate font-mono text-[11px]" dir="ltr">
                {selectedAccount?.base_url ?? supplierMeta?.default_base_url ?? supplierIdentity.domain}
              </span>
              <span>·</span>
              <span>{supplierIdentity.regionHint[locale]}</span>
              {#if supplierAccounts.length > 1}
                <span>·</span>
                <span class="font-medium text-foreground">
                  {formatNumber(supplierAccounts.length, locale)}
                  {locale === 'ar' ? 'حسابات مستقلة تحت هذا المورّد' : 'independent accounts under this supplier'}
                </span>
              {/if}
            </div>
          </div>
        </div>

        <div class="flex min-w-0 flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            class="rounded-xl"
            onclick={() => void goto(`/commerce/compare?supplier=${encodeURIComponent(supplierKind)}`)}
          >
            <GitCompareArrows size={13} aria-hidden="true" />
            <span>{locale === 'ar' ? 'مقارنة عروضه' : 'Compare Offers'}</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            class="rounded-xl"
            disabled={accessDenied}
            title={accessDenied ? tr(m.commerce_access_denied_help) : undefined}
            onclick={() => vaultSheets?.openAdd(supplierKind)}
          >
            <Plus size={13} aria-hidden="true" />
            <span>{locale === 'ar' ? 'إضافة حساب آخر' : 'Add Account'}</span>
          </Button>

          {#if selectedAccount}
            <Button
              size="sm"
              class="rounded-xl"
              disabled={busySync || accessDenied || !selectedAccount.has_api_key}
              title={!selectedAccount.has_api_key
                ? (locale === 'ar' ? 'عيّن مفتاح API لهذا الحساب لتفعيل المزامنة' : 'Configure an API key to enable syncing')
                : accessDenied
                  ? tr(m.commerce_access_denied_help)
                  : undefined}
              onclick={handleSyncSelected}
            >
              <RefreshCw size={13} class={busySync ? 'animate-spin' : ''} aria-hidden="true" />
              <span>{tr(m.commerce_sync_now)}</span>
            </Button>
          {/if}
        </div>
      </div>

      <!-- Independent Account Selector -->
      {#if accountsQuery.isLoading && allAccounts.length === 0}
        <div class="border-t border-[var(--dash-hairline)] pt-4">
          <MulverseLoader variant="inline" size="sm" label={locale === 'ar' ? 'جارٍ تحميل حسابات المورّد...' : 'Loading supplier accounts...'} />
        </div>
      {:else if accountsQuery.isError && !accessDenied}
        <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/35 bg-destructive/5 p-3.5 text-xs">
          <span class="text-destructive">
            {locale === 'ar' ? 'تعذر تحميل حسابات هذا المورّد.' : 'Failed to load supplier accounts.'}
          </span>
          <Button size="xs" variant="outline" onclick={refreshAll}>{tr(m.commerce_refresh)}</Button>
        </div>
      {:else if supplierAccounts.length === 0}
        <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--dash-hairline-strong)] bg-[var(--dash-surface-elevated)] p-5">
          <div class="grid gap-1">
            <span class="text-sm font-semibold text-foreground">
              {locale === 'ar' ? 'لم يُربط أي حساب لهذا المورّد بعد' : 'No supplier account connected yet'}
            </span>
            <span class="text-xs text-muted-foreground">
              {locale === 'ar'
                ? 'أضف حساب مورد جديد مع اختبار اتصال GET قبل الحفظ وتشفير المفتاح تلقائياً على الخادم.'
                : 'Add a supplier account with pre-save GET-only connection testing and server-side vault encryption.'}
            </span>
          </div>
          <Button size="sm" onclick={() => vaultSheets?.openAdd(supplierKind)} disabled={accessDenied}>
            <Plus size={13} aria-hidden="true" />
            <span>{tr(m.commerce_add_account)}</span>
          </Button>
        </div>
      {:else}
        <div class="grid min-w-0 gap-2.5 border-t border-[var(--dash-hairline)] pt-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {supplierAccounts.length > 1
                ? (locale === 'ar'
                    ? 'اختر حساب المورّد (كل حساب معزول بالكامل في الرصيد والمفتاح والعروض)'
                    : 'Select Supplier Account (balances, credentials, sync history & offers remain strictly isolated)')
                : (locale === 'ar' ? 'حساب المورّد النشط' : 'Connected Supplier Account')}
            </span>
            {#if selectedAccount}
              <div class="flex flex-wrap items-center gap-1.5">
                <Button size="xs" variant="outline" onclick={() => vaultSheets?.openRotateKey(selectedAccount)} disabled={busySync || accessDenied}>
                  <KeyRound size={12} aria-hidden="true" />
                  <span>{tr(m.commerce_rotate_key)}</span>
                </Button>
                <Button size="xs" variant="outline" onclick={() => vaultSheets?.openEdit(selectedAccount)} disabled={busySync || accessDenied}>
                  <Edit3 size={12} aria-hidden="true" />
                  <span>{tr(m.commerce_edit_account)}</span>
                </Button>
                {#if selectedAccount.has_api_key}
                  <Button size="xs" variant="ghost" onclick={handleRevokeKey} disabled={busySync || accessDenied}>
                    <ShieldOff size={12} aria-hidden="true" />
                    <span>{tr(m.commerce_revoke_key)}</span>
                  </Button>
                {/if}
              </div>
            {/if}
          </div>

          <div
            class={`grid grid-cols-1 gap-2.5 ${supplierAccounts.length >= 3 ? 'lg:grid-cols-3' : supplierAccounts.length === 2 ? 'md:grid-cols-2' : ''}`}
            role="radiogroup"
            aria-label={locale === 'ar' ? 'حسابات المورّد المستقلة' : 'Independent supplier accounts'}
          >
            {#each supplierAccounts as acc (acc.id)}
              {@const isSelected = selectedAccount?.id === acc.id}
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                onclick={() => selectAccount(acc.id)}
                class={`flex min-w-0 flex-col gap-2 rounded-xl border p-3.5 text-start transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isSelected
                    ? 'border-foreground/60 bg-foreground/[0.05] shadow-xs ring-1 ring-foreground/25'
                    : 'border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] hover:border-[var(--dash-hairline-strong)]'
                }`}
              >
                <div class="flex min-w-0 items-center justify-between gap-2">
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
                    <span class="truncate text-xs font-semibold text-foreground">{acc.account_label}</span>
                  </div>
                  {#if acc.api_key_hint}
                    <code class="shrink-0 font-mono text-[10px] text-muted-foreground" dir="ltr">{acc.api_key_hint}</code>
                  {/if}
                </div>

                <div class="grid grid-cols-3 gap-2 text-[11px]">
                  <div class="min-w-0">
                    <div class="text-[10px] text-muted-foreground">{locale === 'ar' ? 'الرصيد' : 'Balance'}</div>
                    <div class="dash-nums truncate font-mono font-semibold text-foreground" dir="ltr">
                      {acc.wallet_balance != null
                        ? `${acc.wallet_balance} ${acc.wallet_currency ?? acc.default_currency}`
                        : `— ${acc.default_currency}`}
                    </div>
                  </div>
                  <div class="min-w-0">
                    <div class="text-[10px] text-muted-foreground">{locale === 'ar' ? 'العروض' : 'Offers'}</div>
                    <div class="dash-nums font-semibold text-foreground">
                      {formatNumber(acc.product_count, locale)}
                      <span class="font-normal text-[var(--store-verified)]">
                        ({formatNumber(acc.available_product_count, locale)})
                      </span>
                    </div>
                  </div>
                  <div class="min-w-0">
                    <div class="text-[10px] text-muted-foreground">{locale === 'ar' ? 'الاستجابة' : 'Latency'}</div>
                    <div class="dash-nums font-medium text-foreground">
                      {formatLatency(acc.last_latency_ms, locale)}
                    </div>
                  </div>
                </div>
              </button>
            {/each}
          </div>
        </div>
      {/if}
    </CardContent>
  </Card>

  {#if selectedAccount}
    <!-- Workspace Inner Sections (controlled cleanly so switching preserves selectedAccountId) -->
    <Tabs value={activeSection} onValueChange={selectSection} class="grid min-w-0 gap-4">
      <TabsList class="scrollbar-hidden max-w-full overflow-x-auto sm:w-fit">
        <TabsTrigger value="overview">{tr(m.commerce_tab_overview)}</TabsTrigger>
        <TabsTrigger value="products">
          {tr(m.commerce_tab_products)} ({formatNumber(accountOffers.length, locale)})
        </TabsTrigger>
        <TabsTrigger value="sync">
          {tr(m.commerce_tab_sync)} ({formatNumber(accountSnapshots.length, locale)})
        </TabsTrigger>
      </TabsList>

      <!-- TAB 1: OVERVIEW -->
      <TabsContent value="overview" class="grid min-w-0 gap-4">
        <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <!-- Selected Account Health & Balance -->
          <Card>
            <CardHeader class="border-b border-[var(--dash-hairline)] px-5 py-3.5">
              <div class="flex items-center gap-2">
                <Wallet size={15} aria-hidden="true" />
                <CardTitle class="text-sm font-semibold">
                  {locale === 'ar' ? 'حالة الحساب والرصيد' : 'Account Health & Balance'}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent class="grid gap-3 p-5 text-xs">
              <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3.5">
                <span class="text-[11px] text-muted-foreground">
                  {locale === 'ar' ? 'الرصيد الفعلي للحساب' : 'Current Account Balance'}
                </span>
                <div class="dash-nums mt-1 font-mono text-2xl font-semibold text-foreground" dir="ltr">
                  {selectedAccount.wallet_balance != null
                    ? `${selectedAccount.wallet_balance} ${selectedAccount.wallet_currency ?? selectedAccount.default_currency}`
                    : '—'}
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5 text-[11.5px]">
                <div class="grid gap-0.5">
                  <span class="text-muted-foreground">{locale === 'ar' ? 'الحالة' : 'Status'}</span>
                  <div>
                    <Badge variant={statusBadgeVariant(selectedAccount.connection_status)} class="text-[10.5px]">
                      {statusLabel(selectedAccount.connection_status, locale)}
                    </Badge>
                  </div>
                </div>
                <div class="grid gap-0.5">
                  <span class="text-muted-foreground">{locale === 'ar' ? 'زمن الاستجابة' : 'Response Time'}</span>
                  <strong class="dash-nums text-foreground">{formatLatency(selectedAccount.last_latency_ms, locale)}</strong>
                </div>
                <div class="grid gap-0.5">
                  <span class="text-muted-foreground">{locale === 'ar' ? 'آخر مزامنة ناجحة' : 'Last Successful Sync'}</span>
                  <strong class="dash-nums text-foreground">{formatShortDate(selectedAccount.last_success_at, locale)}</strong>
                </div>
                <div class="grid gap-0.5">
                  <span class="text-muted-foreground">{locale === 'ar' ? 'المفتاح المشفر' : 'Encrypted Key'}</span>
                  <strong class="font-mono text-foreground" dir="ltr">
                    {selectedAccount.api_key_hint ?? '—'} (v{selectedAccount.encryption_key_version})
                  </strong>
                </div>
                <div class="grid gap-0.5">
                  <span class="text-muted-foreground">{locale === 'ar' ? 'دورية المزامنة' : 'Sync Interval'}</span>
                  <strong class="dash-nums text-foreground">
                    {locale === 'ar' ? `كل ${formatNumber(selectedAccount.sync_interval_secs, locale)} ث` : `Every ${formatNumber(selectedAccount.sync_interval_secs, locale)}s`}
                  </strong>
                </div>
                <div class="grid gap-0.5">
                  <span class="text-muted-foreground">{locale === 'ar' ? 'المهلة' : 'Timeout'}</span>
                  <strong class="dash-nums text-foreground">{formatLatency(selectedAccount.timeout_ms, locale)}</strong>
                </div>
              </div>

              {#if selectedAccount.last_error}
                <div class="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-destructive">
                  <AlertTriangle size={14} class="mt-0.5 shrink-0" aria-hidden="true" />
                  <span class="break-words">{selectedAccount.last_error}</span>
                </div>
              {/if}
            </CardContent>
          </Card>

          <!-- Inventory Statistics & Price Ranges -->
          <Card>
            <CardHeader class="border-b border-[var(--dash-hairline)] px-5 py-3.5">
              <div class="flex items-center gap-2">
                <Package size={15} aria-hidden="true" />
                <CardTitle class="text-sm font-semibold">
                  {locale === 'ar' ? 'إحصاءات المنتجات والمخزون' : 'Product & Stock Statistics'}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent class="grid gap-3 p-5 text-xs">
              <div class="grid grid-cols-2 gap-2.5">
                <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3">
                  <div class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'إجمالي العروض' : 'Total Offers'}</div>
                  <div class="dash-nums mt-0.5 text-xl font-semibold text-foreground">
                    {formatNumber(selectedAccount.product_count, locale)}
                  </div>
                </div>
                <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3">
                  <div class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'المتاح للبيع' : 'Available'}</div>
                  <div class="dash-nums mt-0.5 text-xl font-semibold text-[var(--store-verified)]">
                    {formatNumber(selectedAccount.available_product_count, locale)}
                  </div>
                </div>
                <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3">
                  <div class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'وحدات المخزون المحدد' : 'Finite Stock Units'}</div>
                  <div class="dash-nums mt-0.5 text-lg font-semibold text-foreground">
                    {formatNumber(selectedAccount.finite_stock_total, locale)}
                  </div>
                </div>
                <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3">
                  <div class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'مفتوح / مستبعد' : 'Open / Excluded'}</div>
                  <div class="dash-nums mt-0.5 text-lg font-semibold text-foreground">
                    {formatNumber(selectedAccount.non_finite_available_count, locale)} / {formatNumber(selectedAccount.excluded_product_count, locale)}
                  </div>
                </div>
              </div>

              {#if priceStats.length > 0}
                <div class="grid gap-1.5 border-t border-[var(--dash-hairline)] pt-3">
                  <span class="text-[11px] font-medium text-muted-foreground">
                    {locale === 'ar' ? 'نطاق أسعار الشراء الأصلية' : 'Original Wholesale Price Ranges'}
                  </span>
                  {#each priceStats as [currency, stat] (currency)}
                    <div class="flex items-center justify-between rounded-lg bg-[var(--dash-surface-elevated)] px-3 py-1.5 font-mono text-[11px]">
                      <span class="font-semibold text-foreground">{currency}</span>
                      <span class="dash-nums text-muted-foreground" dir="ltr">
                        {formatPriceAmount(stat.min, null, locale)} – {formatPriceAmount(stat.max, currency, locale)}
                      </span>
                    </div>
                  {/each}
                </div>
              {/if}
            </CardContent>
          </Card>

          <!-- Recognized Brands Inside This Supplier -->
          <Card>
            <CardHeader class="border-b border-[var(--dash-hairline)] px-5 py-3.5">
              <div class="flex items-center gap-2">
                <Sparkles size={15} aria-hidden="true" />
                <CardTitle class="text-sm font-semibold">
                  {locale === 'ar' ? 'أبرز المنتجات والعلامات المرصودة' : 'Top Recognized Product Families'}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent class="grid gap-3 p-5 text-xs">
              {#if offersQuery.isLoading && accountOffers.length === 0}
                <MulverseLoader variant="inline" size="sm" label={locale === 'ar' ? 'جارٍ تحليل العروض...' : 'Analyzing offers...'} />
              {:else if brandBreakdown.length === 0}
                <p class="m-0 py-4 text-center text-muted-foreground">
                  {locale === 'ar' ? 'استعرض جميع العروض من تبويب المنتجات والعروض.' : 'Browse all offers in the Products & Offers tab.'}
                </p>
              {:else}
                <div class="flex flex-wrap gap-1.5">
                  {#each brandBreakdown as [slug, count] (slug)}
                    <button
                      type="button"
                      class="inline-flex items-center gap-1.5 rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] px-2.5 py-1.5 text-[11px] font-medium text-foreground transition-colors hover:border-foreground/40"
                      onclick={() => {
                        searchInput = slug;
                        searchText = slug;
                        selectSection('products');
                      }}
                    >
                      <BrandMark {slug} label={slug} size="sm" {darkTheme} />
                      <span>{slug}</span>
                      <span class="dash-nums font-mono text-[10px] text-muted-foreground">
                        {formatNumber(count, locale)}
                      </span>
                    </button>
                  {/each}
                </div>
              {/if}

              <Button
                size="sm"
                variant="outline"
                class="mt-1 rounded-xl"
                onclick={() => selectSection('products')}
              >
                <span>{locale === 'ar' ? 'استعراض كافة منتجات هذا الحساب' : 'Explore All Offers in This Account'}</span>
              </Button>
            </CardContent>
          </Card>
        </div>

        <!-- Recent Sync Snapshots Preview -->
        <Card>
          <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-[var(--dash-hairline)] px-5 py-3.5">
            <div class="flex items-center gap-2">
              <History size={15} aria-hidden="true" />
              <CardTitle class="text-sm font-semibold">
                {locale === 'ar' ? 'آخر عمليات المزامنة لهذا الحساب' : 'Recent Synchronization History'}
              </CardTitle>
            </div>
            <Button
              size="xs"
              variant="ghost"
              onclick={() => selectSection('sync')}
            >
              {locale === 'ar' ? 'عرض السجل الكامل' : 'View Full Sync Log'}
            </Button>
          </CardHeader>
          <CardContent class="p-0">
            {#if snapshotsQuery.isLoading}
              <div class="p-5">
                <MulverseLoader variant="inline" size="sm" label={locale === 'ar' ? 'جارٍ تحميل سجل المزامنة...' : 'Loading snapshots...'} />
              </div>
            {:else if accountSnapshots.length === 0}
              <p class="m-0 px-5 py-6 text-center text-xs text-muted-foreground">
                {locale === 'ar' ? 'لا توجد لقطات مزامنة مسجلة بعد.' : 'No sync snapshots recorded yet.'}
              </p>
            {:else}
              <div class="divide-y divide-[var(--dash-hairline)]">
                {#each accountSnapshots.slice(0, 5) as snap (snap.id)}
                  <div class="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs">
                    <div class="flex flex-wrap items-center gap-2">
                      <Badge variant={snap.status === 'healthy' || snap.status === 'not_modified' ? 'success' : 'failure'} class="text-[10.5px]">
                        {snap.status}
                      </Badge>
                      {#if snap.is_last_good}
                        <Badge variant="lime" class="text-[10px]">{locale === 'ar' ? 'آخر نسخة صالحة' : 'Last Good'}</Badge>
                      {/if}
                      <span class="dash-nums font-medium text-foreground">
                        {formatNumber(snap.product_count, locale)} {locale === 'ar' ? 'عرض' : 'offers'}
                      </span>
                      <span class="dash-nums text-muted-foreground">{formatLatency(snap.latency_ms, locale)}</span>
                    </div>
                    <span class="dash-nums text-[11px] text-muted-foreground">{formatFullDate(snap.fetched_at, locale)}</span>
                  </div>
                {/each}
              </div>
            {/if}
          </CardContent>
        </Card>
      </TabsContent>

      <!-- TAB 2: DEDICATED SUPPLIER PRODUCTS & OFFERS EXPLORER -->
      <TabsContent value="products" class="grid min-w-0 gap-4">
        <Card>
          <CardHeader class="grid gap-3 border-b border-[var(--dash-hairline)] px-4 py-4 sm:px-5">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="grid min-w-0 gap-0.5">
                <CardTitle class="text-sm font-semibold">
                  {locale === 'ar'
                    ? `منتجات وعروض ${selectedAccount.account_label}`
                    : `${selectedAccount.account_label} — Products & Offers`}
                </CardTitle>
                <span class="dash-nums text-[11.5px] text-muted-foreground">
                  {#if offersQuery.isLoading && accountOffers.length === 0}
                    {locale === 'ar' ? 'جارٍ تحميل العروض...' : 'Loading account offers...'}
                  {:else}
                    {locale === 'ar'
                      ? `عرض ${formatNumber(filteredOffers.length, locale)} من أصل ${formatNumber(accountOffers.length, locale)} عرض خاص بهذا الحساب فقط`
                      : `Showing ${formatNumber(filteredOffers.length, locale)} of ${formatNumber(accountOffers.length, locale)} offers strictly belonging to this account`}
                  {/if}
                </span>
              </div>

              {#if hasActiveFilters}
                <Button size="xs" variant="ghost" onclick={clearFilters}>
                  {locale === 'ar' ? 'مسح الفلاتر' : 'Clear Filters'}
                </Button>
              {/if}
            </div>

            <!-- Search, Filter & Sort Toolbar -->
            <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
              <div class="relative min-w-0 lg:col-span-2">
                <Search size={13} class="pointer-events-none absolute inset-y-0 start-3 my-auto text-muted-foreground" aria-hidden="true" />
                <Input
                  class="h-8 w-full rounded-xl ps-8 text-xs"
                  aria-label={locale === 'ar' ? 'البحث في عروض هذا الحساب' : 'Search account offers'}
                  placeholder={locale === 'ar' ? 'ابحث بالاسم، المعرّف، الوصف، أو الفئة...' : 'Search by name, SKU, description, category...'}
                  bind:value={searchInput}
                />
              </div>

              <select
                aria-label={locale === 'ar' ? 'تصفية حسب التوفر' : 'Filter by availability'}
                class="h-8 w-full rounded-xl border border-input bg-background px-2.5 text-xs text-foreground"
                bind:value={availabilityFilter}
              >
                <option value="all">{locale === 'ar' ? 'كل حالات التوفر' : 'All Availability'}</option>
                <option value="available">{locale === 'ar' ? 'متوفر فقط' : 'Available Only'}</option>
                <option value="out_of_stock">{locale === 'ar' ? 'نفد المخزون' : 'Out of Stock'}</option>
                <option value="excluded">{locale === 'ar' ? 'مستبعد فقط' : 'Excluded Only'}</option>
              </select>

              <select
                aria-label={locale === 'ar' ? 'تصفية حسب العملة' : 'Filter by currency'}
                class="h-8 w-full rounded-xl border border-input bg-background px-2.5 text-xs text-foreground"
                bind:value={currencyFilter}
              >
                <option value="">{locale === 'ar' ? 'كل العملات' : 'All Currencies'}</option>
                {#each availableCurrencies as cur (cur)}
                  <option value={cur}>{cur}</option>
                {/each}
              </select>

              <select
                aria-label={locale === 'ar' ? 'تصفية حسب طريقة التفعيل' : 'Filter by activation mode'}
                class="h-8 w-full rounded-xl border border-input bg-background px-2.5 text-xs text-foreground"
                bind:value={activationFilter}
              >
                <option value="">{locale === 'ar' ? 'كل طرق التفعيل' : 'All Activation Modes'}</option>
                {#each availableActivations as mode (mode)}
                  <option value={mode}>{activationLabel(mode, locale)}</option>
                {/each}
              </select>

              <select
                aria-label={locale === 'ar' ? 'ترتيب العروض' : 'Sort offers'}
                class="h-8 w-full rounded-xl border border-input bg-background px-2.5 text-xs text-foreground"
                bind:value={sortBy}
              >
                <option value="name_asc">{locale === 'ar' ? 'الاسم (أ-ي)' : 'Name (A–Z)'}</option>
                <option value="price_asc">{locale === 'ar' ? 'السعر: الأقل أولاً' : 'Price: Low to High'}</option>
                <option value="price_desc">{locale === 'ar' ? 'السعر: الأعلى أولاً' : 'Price: High to Low'}</option>
                <option value="stock_desc">{locale === 'ar' ? 'المخزون: الأعلى أولاً' : 'Stock: High to Low'}</option>
                <option value="updated_desc">{locale === 'ar' ? 'الأحدث تحديثاً' : 'Most Recently Updated'}</option>
              </select>
            </div>
          </CardHeader>

          <CardContent class="min-w-0 p-0">
            {#if offersQuery.isLoading && accountOffers.length === 0}
              <MulverseLoader
                variant="section"
                size="sm"
                label={locale === 'ar' ? 'جارٍ تحميل عروض المورّد...' : 'Loading supplier offers...'}
              />
            {:else if offersQuery.isError}
              <div class="flex flex-col items-center gap-2.5 px-5 py-10 text-center text-xs">
                <AlertTriangle size={18} class="text-destructive" aria-hidden="true" />
                <p class="m-0 font-medium text-foreground">
                  {locale === 'ar' ? 'تعذر تحميل عروض هذا الحساب.' : 'Failed to load offers for this account.'}
                </p>
                <Button size="xs" variant="outline" onclick={() => void offersQuery.refetch()}>
                  <RefreshCw size={12} aria-hidden="true" />
                  <span>{tr(m.commerce_refresh)}</span>
                </Button>
              </div>
            {:else if pagedOffers.length === 0}
              <div class="flex flex-col items-center gap-2.5 px-5 py-12 text-center">
                <p class="m-0 text-sm font-medium text-foreground">
                  {accountOffers.length === 0
                    ? (locale === 'ar' ? 'لا توجد عروض مسجلة لهذا الحساب في قاعدة البيانات بعد.' : 'No offers recorded yet for this account.')
                    : (locale === 'ar' ? 'لا توجد عروض مطابقة لمعايير البحث الحالية.' : 'No supplier offers match the active filters.')}
                </p>
                {#if hasActiveFilters}
                  <Button size="xs" variant="outline" onclick={clearFilters}>
                    {locale === 'ar' ? 'عرض جميع العروض' : 'Show All Offers'}
                  </Button>
                {/if}
              </div>
            {:else}
              <div class="w-full overflow-x-auto">
                <table class="w-full text-start text-xs">
                  <thead class="border-b border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] text-[11px] text-muted-foreground">
                    <tr>
                      <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'المنتج والوصف' : 'Supplier Offer & Description'}</th>
                      <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'السعر الأصلي' : 'Original Price'}</th>
                      <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'المخزون' : 'Stock'}</th>
                      <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'المدة والتسليم' : 'Duration & Delivery'}</th>
                      <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'الضمان' : 'Warranty'}</th>
                      <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'آخر تحديث' : 'Updated'}</th>
                      <th class="px-4 py-2.5 text-end font-medium">{locale === 'ar' ? 'إجراءات' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[var(--dash-hairline)]">
                    {#each pagedOffers as item (item.offer.id)}
                      {@const stockMeta = formatStockSummary(item.offer, locale)}
                      <tr
                        class={`transition-colors hover:bg-foreground/[0.025] ${item.offer.is_excluded ? 'opacity-70' : ''}`}
                      >
                        <td class="max-w-[340px] px-4 py-3">
                          <div class="flex items-start gap-2.5">
                            <BrandMark slug={item.suggested_brand_slug} label={item.offer.name} size="sm" {darkTheme} />
                            <div class="grid min-w-0 gap-0.5">
                              <button
                                type="button"
                                class="truncate text-start font-medium text-foreground hover:underline"
                                dir="auto"
                                onclick={() => openOfferDetails(item)}
                              >
                                {item.offer.name}
                              </button>
                              {#if item.offer.description}
                                <span class="line-clamp-1 text-[11px] text-muted-foreground" dir="auto">
                                  {item.offer.description}
                                </span>
                              {/if}
                              <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
                                <span class="font-mono text-[10px] text-muted-foreground" dir="ltr">
                                  #{item.offer.external_product_id}
                                </span>
                                {#if item.suggested_brand_slug}
                                  <Badge variant="outline" class="px-1.5 py-0 text-[9.5px]">
                                    {item.suggested_brand_slug}
                                  </Badge>
                                {/if}
                                <Badge variant={classificationBadgeVariant(item.offer.product_classification)} class="px-1.5 py-0 text-[9.5px]">
                                  {classificationLabel(item.offer.product_classification, locale)}
                                </Badge>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td class="whitespace-nowrap px-4 py-3 font-mono">
                          <div class="dash-nums font-semibold text-foreground" dir="ltr">
                            {formatPriceAmount(item.offer.wholesale_cost, item.offer.wholesale_currency, locale)}
                          </div>
                          {#if item.offer.price_per > 1}
                            <div class="text-[10px] text-muted-foreground">
                              {locale === 'ar'
                                ? `لكل ${formatNumber(item.offer.price_per, locale)} وحدة`
                                : `/ ${formatNumber(item.offer.price_per, locale)} units`}
                            </div>
                          {/if}
                          {#if item.offer.reference_retail_price}
                            <div class="dash-nums text-[10px] text-muted-foreground" dir="ltr">
                              {locale === 'ar' ? 'تجزئة:' : 'Ref:'} {formatPriceAmount(item.offer.reference_retail_price, item.offer.wholesale_currency, locale)}
                            </div>
                          {/if}
                        </td>

                        <td class="whitespace-nowrap px-4 py-3">
                          <Badge variant={stockMeta.variant} class="text-[10.5px]">
                            {stockMeta.label}
                          </Badge>
                          {#if item.offer.is_excluded && item.offer.exclusion_reason}
                            <div class="mt-0.5 max-w-[140px] truncate font-mono text-[10px] text-muted-foreground">
                              {item.offer.exclusion_reason}
                            </div>
                          {/if}
                        </td>

                        <td class="whitespace-nowrap px-4 py-3">
                          <div class="font-medium text-foreground">
                            {formatDurationText(item.offer.duration_value, item.offer.duration_unit, locale)}
                          </div>
                          <div class="text-[10.5px] text-muted-foreground">
                            {activationLabel(item.offer.activation_mode, locale)} · {deliveryModeLabel(item.offer.delivery_mode, locale)}
                          </div>
                        </td>

                        <td class="max-w-[170px] px-4 py-3">
                          <span class="line-clamp-2 text-[11px] text-foreground/90" dir="auto">
                            {formatWarrantyBadge(item.offer, locale)}
                          </span>
                        </td>

                        <td class="whitespace-nowrap px-4 py-3 text-[11px] text-muted-foreground">
                          <span class="dash-nums">{formatShortDate(item.offer.last_seen_at, locale)}</span>
                        </td>

                        <td class="whitespace-nowrap px-4 py-3 text-end">
                          <div class="flex items-center justify-end gap-1">
                            <Button
                              size="xs"
                              variant="outline"
                              onclick={() => openOfferDetails(item)}
                            >
                              <Eye size={11.5} aria-hidden="true" />
                              <span>{locale === 'ar' ? 'التفاصيل' : 'Details'}</span>
                            </Button>
                            <Button
                              size="xs"
                              variant="ghost"
                              title={locale === 'ar' ? 'مقارنة عبر الموردين' : 'Compare across suppliers'}
                              aria-label={locale === 'ar' ? `مقارنة ${item.offer.name}` : `Compare ${item.offer.name}`}
                              onclick={() => void goto(`/commerce/compare?pin=${encodeURIComponent(item.offer.id)}`)}
                            >
                              <ArrowUpDown size={12} />
                            </Button>
                            {#if !item.offer.is_excluded}
                              <Button
                                size="xs"
                                variant="ghost"
                                title={locale === 'ar' ? 'تحويل لمنتج مولفيرس' : 'Curate into Mulverse Product'}
                                aria-label={locale === 'ar' ? `تحويل ${item.offer.name} لمنتج` : `Curate ${item.offer.name}`}
                                onclick={() => void goto(`/commerce/catalog?curate=${encodeURIComponent(item.offer.id)}`)}
                              >
                                <Layers size={12} />
                              </Button>
                            {/if}
                          </div>
                        </td>
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>

              <!-- Pagination Bar -->
              <div class="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--dash-hairline)] px-4 py-3 text-xs text-muted-foreground sm:px-5">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="dash-nums">
                    {locale === 'ar'
                      ? `الصفحة ${formatNumber(currentPage, locale)} من ${formatNumber(totalPages, locale)} (${formatNumber(filteredOffers.length, locale)} عرض)`
                      : `Page ${formatNumber(currentPage, locale)} of ${formatNumber(totalPages, locale)} (${formatNumber(filteredOffers.length, locale)} offers)`}
                  </span>
                  <select
                    aria-label={locale === 'ar' ? 'عدد الصفوف في الصفحة' : 'Rows per page'}
                    class="h-7 rounded-lg border border-input bg-background px-2 text-[11px] text-foreground"
                    bind:value={pageSize}
                  >
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>

                <div class="flex items-center gap-1.5">
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={currentPage <= 1}
                    onclick={() => {
                      currentPage = Math.max(1, currentPage - 1);
                    }}
                  >
                    <ChevronLeft size={13} class="rtl:rotate-180" aria-hidden="true" />
                    <span>{locale === 'ar' ? 'السابق' : 'Previous'}</span>
                  </Button>
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={currentPage >= totalPages}
                    onclick={() => {
                      currentPage = Math.min(totalPages, currentPage + 1);
                    }}
                  >
                    <span>{locale === 'ar' ? 'التالي' : 'Next'}</span>
                    <ChevronRight size={13} class="rtl:rotate-180" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            {/if}
          </CardContent>
        </Card>
      </TabsContent>

      <!-- TAB 3: SYNCHRONIZATION DIAGNOSTICS & HISTORY -->
      <TabsContent value="sync" class="grid min-w-0 gap-4">
        <div class="dash-glass-panel grid grid-cols-1 gap-px overflow-hidden rounded-2xl bg-[var(--dash-hairline)] sm:grid-cols-2 lg:grid-cols-4">
          <div class="grid gap-1 bg-[var(--dash-surface)]/90 p-4">
            <span class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'آخر مزامنة ناجحة' : 'Last Successful Sync'}</span>
            <strong class="dash-nums text-sm text-foreground">{formatFullDate(selectedAccount.last_success_at, locale)}</strong>
          </div>
          <div class="grid gap-1 bg-[var(--dash-surface)]/90 p-4">
            <span class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'مدة الاستجابة' : 'Sync Duration'}</span>
            <strong class="dash-nums text-sm text-foreground">{formatLatency(selectedAccount.last_latency_ms, locale)}</strong>
          </div>
          <div class="grid gap-1 bg-[var(--dash-surface)]/90 p-4">
            <span class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'حالة حد المعدل' : 'Rate-Limit Status'}</span>
            <div>
              {#if selectedAccount.rate_limit_until && new Date(selectedAccount.rate_limit_until) > new Date()}
                <Badge variant="warning" class="text-[10.5px]">
                  {formatShortDate(selectedAccount.rate_limit_until, locale)}
                </Badge>
              {:else}
                <Badge variant="success" class="gap-1 text-[10.5px]">
                  <ShieldCheck size={11} aria-hidden="true" />
                  {locale === 'ar' ? 'طبيعي (دون قيود)' : 'Clear'}
                </Badge>
              {/if}
            </div>
          </div>
          <div class="grid gap-1 bg-[var(--dash-surface)]/90 p-4">
            <span class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'فترة إعادة المحاولة' : 'Sync Cadence'}</span>
            <strong class="dash-nums text-sm text-foreground">
              {locale === 'ar' ? `كل ${formatNumber(selectedAccount.sync_interval_secs, locale)} ثانية` : `Every ${formatNumber(selectedAccount.sync_interval_secs, locale)}s`}
            </strong>
          </div>
        </div>

        {#if selectedAccount.last_error || (selectedAccount.rate_limit_until && new Date(selectedAccount.rate_limit_until) > new Date())}
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/35 bg-destructive/5 p-4 text-xs">
            <div class="flex items-start gap-2.5">
              <AlertTriangle size={16} class="mt-0.5 shrink-0 text-destructive" aria-hidden="true" />
              <div class="grid gap-0.5">
                <strong class="text-foreground">{locale === 'ar' ? 'تنبيه المزامنة لحساب المورّد' : 'Synchronization Diagnostics'}</strong>
                {#if selectedAccount.last_error}
                  <span class="text-destructive">{selectedAccount.last_error}</span>
                {/if}
                {#if selectedAccount.rate_limit_until}
                  <span class="text-muted-foreground">
                    {locale === 'ar' ? 'التهدئة حتى:' : 'Cooldown until:'} {formatFullDate(selectedAccount.rate_limit_until, locale)}
                  </span>
                {/if}
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              {#if selectedAccount.rate_limit_until}
                <Button size="xs" variant="outline" onclick={handleResetCooldown} disabled={busySync}>
                  {tr(m.commerce_reset_cooldown)}
                </Button>
              {/if}
              <Button size="xs" onclick={handleSyncSelected} disabled={busySync || !selectedAccount.has_api_key}>
                <RefreshCw size={12} class={busySync ? 'animate-spin' : ''} aria-hidden="true" />
                {tr(m.commerce_sync_now)}
              </Button>
            </div>
          </div>
        {/if}

        <Card>
          <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-[var(--dash-hairline)] px-5 py-3.5">
            <div class="flex items-center gap-2">
              <Clock size={15} aria-hidden="true" />
              <CardTitle class="text-sm font-semibold">
                {locale === 'ar' ? 'سجل لقطات المزامنة (PostgreSQL)' : 'Synchronization Snapshots (PostgreSQL)'}
              </CardTitle>
            </div>
            <Button size="xs" variant="outline" onclick={handleSyncSelected} disabled={busySync || !selectedAccount.has_api_key}>
              <RefreshCw size={12} class={busySync ? 'animate-spin' : ''} aria-hidden="true" />
              {tr(m.commerce_sync_now)}
            </Button>
          </CardHeader>
          <CardContent class="p-0">
            {#if snapshotsQuery.isLoading}
              <div class="p-6">
                <MulverseLoader variant="section" size="sm" label={locale === 'ar' ? 'جارٍ تحميل لقطات المزامنة...' : 'Loading snapshots...'} />
              </div>
            {:else if accountSnapshots.length === 0}
              <p class="m-0 px-5 py-8 text-center text-xs text-muted-foreground">
                {locale === 'ar' ? 'لا توجد لقطات مزامنة مسجلة بعد لهذا الحساب.' : 'No snapshots recorded yet.'}
              </p>
            {:else}
              <div class="w-full overflow-x-auto">
                <table class="w-full text-start text-xs">
                  <thead class="border-b border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] text-[11px] text-muted-foreground">
                    <tr>
                      <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'الحالة' : 'Status'}</th>
                      <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'عدد المنتجات' : 'Offers Retrieved'}</th>
                      <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'المدة' : 'Duration'}</th>
                      <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'حجم الحمولة' : 'Payload'}</th>
                      <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'الوقت' : 'Fetched At'}</th>
                      <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'التشخيص / الأخطاء' : 'Error Details'}</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[var(--dash-hairline)]">
                    {#each accountSnapshots as snap (snap.id)}
                      <tr>
                        <td class="whitespace-nowrap px-4 py-2.5">
                          <div class="flex items-center gap-1.5">
                            <Badge variant={snap.status === 'healthy' || snap.status === 'not_modified' ? 'success' : 'failure'} class="text-[10.5px]">
                              {snap.status}
                            </Badge>
                            {#if snap.is_last_good}
                              <Badge variant="lime" class="text-[10px]">
                                {locale === 'ar' ? 'آخر نسخة صالحة' : 'Last Good'}
                              </Badge>
                            {/if}
                          </div>
                        </td>
                        <td class="dash-nums whitespace-nowrap px-4 py-2.5 font-mono font-semibold text-foreground">
                          {formatNumber(snap.product_count, locale)}
                        </td>
                        <td class="dash-nums whitespace-nowrap px-4 py-2.5 font-mono text-muted-foreground">
                          {formatLatency(snap.latency_ms, locale)}
                        </td>
                        <td class="dash-nums whitespace-nowrap px-4 py-2.5 font-mono text-muted-foreground">
                          {formatNumber(Math.round(snap.payload_bytes / 1024), locale)} KB
                        </td>
                        <td class="dash-nums whitespace-nowrap px-4 py-2.5 text-muted-foreground">
                          {formatFullDate(snap.fetched_at, locale)}
                        </td>
                        <td class="max-w-[260px] px-4 py-2.5 text-destructive">
                          <span class="line-clamp-2">{snap.error_message ?? '—'}</span>
                        </td>
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>
            {/if}
          </CardContent>
        </Card>

        <Card>
          <CardHeader class="border-b border-[var(--dash-hairline)] px-5 py-3.5">
            <CardTitle class="text-sm font-semibold">
              {locale === 'ar' ? 'سجل التغيرات المرصودة في هذا الحساب' : 'Account Offer Changes Feed'}
            </CardTitle>
          </CardHeader>
          <CardContent class="p-0">
            {#if changesQuery.isLoading}
              <div class="p-6">
                <MulverseLoader variant="inline" size="sm" label={locale === 'ar' ? 'جارٍ تحميل التغيرات...' : 'Loading offer changes...'} />
              </div>
            {:else if accountChanges.length === 0}
              <p class="m-0 px-5 py-6 text-center text-xs text-muted-foreground">
                {locale === 'ar' ? 'لا توجد تغيرات سعر أو مخزون مسجلة لهذا الحساب بعد.' : 'No price or availability deltas recorded yet for this account.'}
              </p>
            {:else}
              <div class="divide-y divide-[var(--dash-hairline)]">
                {#each accountChanges.slice(0, 30) as ch (ch.id)}
                  <div class="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs">
                    <div class="flex flex-wrap items-center gap-2">
                      <Badge variant={ch.change_kind === 'removed' ? 'failure' : ch.change_kind === 'created' ? 'success' : 'warning'} class="text-[10px]">
                        {changeKindLabel(ch.change_kind, locale)}
                      </Badge>
                      <span class="font-mono text-[11px] font-medium text-foreground" dir="ltr">#{ch.external_product_id}</span>
                      {#if ch.previous_cost || ch.new_cost}
                        <span class="dash-nums font-mono text-[11px] text-muted-foreground" dir="ltr">
                          {ch.previous_cost ?? '—'} → <strong class="text-foreground">{ch.new_cost ?? '—'} {ch.currency}</strong>
                        </span>
                      {/if}
                    </div>
                    <span class="dash-nums text-[11px] text-muted-foreground">{formatShortDate(ch.detected_at, locale)}</span>
                  </div>
                {/each}
              </div>
            {/if}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  {/if}
</section>

<OfferDetailSheet
  bind:open={detailOpen}
  item={detailOffer}
  account={selectedAccount}
  {locale}
  {darkTheme}
/>

<AccountVaultSheets
  bind:this={vaultSheets}
  {kinds}
  onAccountCreated={(created) => {
    if (created.supplier_kind === supplierKind) {
      selectAccount(created.id);
    }
  }}
/>
