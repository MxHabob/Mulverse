<script lang="ts">
  import { getContext } from 'svelte';
  import { createQuery, useQueryClient } from '@tanstack/svelte-query';
  import {
    AlertTriangle,
    ArrowLeftRight,
    Calculator,
    Coins,
    Edit3,
    History,
    Plus,
    Trash2,
    X,
  } from '@lucide/svelte';
  import type {
    FxRateRecord,
    OperationalExpenseItem,
    OperationalExpenseMode,
    PriceCalculationBreakdown,
    PricingImpactComparisonResult,
    PricingRoundingMode,
    PricingRuleRecord,
    PricingScopeType,
    ProfitMode,
    SupplierKind,
  } from '#lib/commerce-sdk/index.js';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import { Switch } from '@mulverse/ui/components/ui/switch';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import {
    brandRegistryQueryOptions,
    commerceAuditQueryOptions,
    commerceOffersQueryOptions,
    commerceOverviewQueryOptions,
    fxRateHistoryQueryOptions,
    fxRatesQueryOptions,
    isCommerceForbidden,
    pricingRulesQueryOptions,
    runComparePricingImpact,
    runDeleteFxRate,
    runDeletePricingRule,
    runSimulatePrice,
    runUpsertFxRate,
    runUpsertPricingRule,
    supplierAccountsQueryOptions,
    supplierKindsQueryOptions,
    workspaceCatalogQueryOptions,
  } from '#lib/commerce-queries.js';
  import { m } from '#lib/paraglide/messages.js';
  import MulverseLoader from '#lib/components/mulverse-loader.svelte';
  import CommerceSubnav from './commerce-subnav.svelte';
  import {
    formatNumber,
    formatShortDate,
    getSupplierIdentity,
    profitModeLabel,
    scopeLabel,
  } from './commerce-utils.js';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const queryClient = useQueryClient();
  const locale = $derived(dashboard.state.locale.current);

  function tr(fn: () => string): string {
    void locale;
    return fn();
  }

  const overviewQuery = createQuery(() => commerceOverviewQueryOptions());
  const fxQuery = createQuery(() => fxRatesQueryOptions());
  const fxHistoryQuery = createQuery(() => fxRateHistoryQueryOptions());
  const rulesQuery = createQuery(() => pricingRulesQueryOptions());
  const auditQuery = createQuery(() => commerceAuditQueryOptions());
  const offersQuery = createQuery(() =>
    commerceOffersQueryOptions({ includeExcluded: false, limit: 5000 }),
  );
  const brandsQuery = createQuery(() => brandRegistryQueryOptions());
  const kindsQuery = createQuery(() => supplierKindsQueryOptions());
  const accountsQuery = createQuery(() => supplierAccountsQueryOptions());
  const workspaceQuery = createQuery(() => workspaceCatalogQueryOptions('YER'));

  const overview = $derived(overviewQuery.data);
  const fxRates = $derived(fxQuery.data ?? []);
  const fxHistory = $derived(fxHistoryQuery.data ?? []);
  const rules = $derived(rulesQuery.data ?? []);
  const pricingAuditEvents = $derived(
    (auditQuery.data ?? []).filter(
      (ev) =>
        ev.event_type.includes('fx')
        || ev.event_type.includes('pricing')
        || ev.resource_type.includes('fx')
        || ev.resource_type.includes('pricing'),
    ).slice(0, 15),
  );
  const offers = $derived(offersQuery.data ?? []);
  const categories = $derived(brandsQuery.data?.categories ?? []);
  const kinds = $derived(kindsQuery.data ?? []);
  const accounts = $derived(accountsQuery.data ?? []);
  const workspace = $derived(workspaceQuery.data ?? []);
  const allPackages = $derived(
    workspace.flatMap((w) =>
      w.packages.map((p) => ({
        id: p.package.id,
        label:
          locale === 'ar'
            ? `${w.product.name_ar} ← ${p.package.name_ar} (${p.package.slug})`
            : `${w.product.name_en} -> ${p.package.name_en} (${p.package.slug})`,
      })),
    ),
  );

  const scopeRank: Record<PricingScopeType, number> = {
    manual: 1,
    package: 2,
    product: 3,
    offer: 4,
    category: 5,
    supplier: 6,
    tier: 7,
    global: 8,
  };

  const sortedRules = $derived(
    [...rules].sort(
      (a, b) => scopeRank[a.scope_type] - scopeRank[b.scope_type] || b.priority - a.priority,
    ),
  );

  const accessDenied = $derived(
    isCommerceForbidden(overviewQuery.error) || isCommerceForbidden(fxQuery.error),
  );

  // FX sheet
  let fxOpen = $state(false);
  let fxEditing = $state(false);
  let fxFrom = $state('USD');
  let fxTo = $state('YER');
  let fxRateVal = $state('');
  let fxEffectiveAt = $state('');
  let fxActive = $state(true);
  let fxNotes = $state('');
  let fxError = $state('');
  let savingFx = $state(false);
  let showFxHistory = $state(false);

  // Pricing rule sheet
  let ruleOpen = $state(false);
  let ruleEditing = $state(false);
  let ruleScope = $state<PricingScopeType>('global');
  let ruleTarget = $state('*');
  let rulePriority = $state('');
  let ruleEnabled = $state(true);
  let ruleDisplayCurrency = $state('YER');
  let ruleProfitMode = $state<ProfitMode>('markup');
  let ruleProfitValue = $state('20');
  let ruleProfitFixed = $state('');
  let ruleFixedExpense = $state('');
  let rulePercentExpense = $state('');
  let ruleTransferFee = $state('');
  let rulePaymentFee = $state('');
  let ruleWarrantyReserve = $state('');
  let ruleOperationalExpenses = $state<OperationalExpenseItem[]>([]);
  let ruleMinProfit = $state('');
  let ruleRoundingStep = $state('50');
  let ruleRoundingMode = $state<PricingRoundingMode>('ceil');
  let ruleFixedSellPrice = $state('');
  let ruleError = $state('');
  let savingRule = $state(false);

  // Before/After Pricing Impact Comparison
  let impactDisplayCurrency = $state('YER');
  let impactFxFrom = $state('USD');
  let impactFxTo = $state('YER');
  let impactFxRate = $state('');
  let impactRunning = $state(false);
  let impactError = $state('');
  let impactResult = $state<PricingImpactComparisonResult | null>(null);

  const ruleCurrencyLabel = $derived(ruleDisplayCurrency.trim().toUpperCase() || 'YER');

  // Live Simulator
  let simUseOffer = $state(false);
  let simOfferId = $state('');
  let simCost = $state('10');
  let simCurrency = $state('USD');
  let simDisplayCurrency = $state('YER');
  let simPricePer = $state('1');
  let simQuantity = $state('1');
  let simCategory = $state('');
  let simSupplier = $state<SupplierKind | ''>('');
  let simRunning = $state(false);
  let simError = $state('');
  let simResult = $state<PriceCalculationBreakdown | null>(null);

  function roundingModeLabel(mode: PricingRoundingMode | string | null | undefined): string {
    switch (mode) {
      case 'ceil':
        return locale === 'ar' ? 'للأعلى (Ceil)' : 'Ceil (Up)';
      case 'floor':
        return locale === 'ar' ? 'للأسفل (Floor)' : 'Floor (Down)';
      default:
        return locale === 'ar' ? 'أقرب قيمة' : 'Nearest';
    }
  }

  function resolveRuleTargetLabel(r: PricingRuleRecord): string {
    if (r.scope_type === 'global' || r.scope_target_id === '*') {
      return '*';
    }
    if (r.scope_type === 'supplier') {
      if (r.scope_target_id.startsWith('account:')) {
        const id = r.scope_target_id.slice('account:'.length);
        const acc = accounts.find((a) => a.id === id);
        if (acc) {
          return `${getSupplierIdentity(acc.supplier_kind).name} · ${acc.account_label}`;
        }
      }
      const kind = kinds.find((k) => k.supplier_kind === r.scope_target_id);
      if (kind) return kind.display_name;
    }
    if (r.scope_type === 'category') {
      const cat = categories.find((c) => c.id === r.scope_target_id);
      if (cat) return `${locale === 'ar' ? cat.name_ar : cat.name_en} (${cat.id})`;
    }
    if (r.scope_type === 'product') {
      const prod = workspace.find((w) => w.product.id === r.scope_target_id)?.product;
      if (prod) return locale === 'ar' ? prod.name_ar : prod.name_en;
    }
    if (r.scope_type === 'package' || r.scope_type === 'manual') {
      const pkg = allPackages.find((p) => p.id === r.scope_target_id);
      if (pkg) return pkg.label;
    }
    if (r.scope_type === 'offer') {
      const off = offers.find((o) => o.offer.id === r.scope_target_id);
      if (off) return `${getSupplierIdentity(off.supplier_kind).name}: ${off.offer.name}`;
    }
    return r.scope_target_id;
  }

  function isValidNonNegativeDecimal(raw: string, allowZero = true): boolean {
    const trimmed = raw.trim();
    if (!trimmed) return true;
    const n = Number(trimmed);
    if (!Number.isFinite(n)) return false;
    return allowZero ? n >= 0 : n > 0;
  }

  function openNewFx(): void {
    fxEditing = false;
    fxFrom = 'USD';
    fxTo = 'YER';
    fxRateVal = '';
    fxEffectiveAt = '';
    fxActive = true;
    fxNotes = '';
    fxError = '';
    fxOpen = true;
  }

  function openEditFx(f: FxRateRecord): void {
    fxEditing = true;
    fxFrom = f.from_currency;
    fxTo = f.to_currency;
    fxRateVal = f.rate;
    fxEffectiveAt = f.effective_at ? f.effective_at.slice(0, 16) : '';
    fxActive = f.is_active;
    fxNotes = f.notes ?? '';
    fxError = '';
    fxOpen = true;
  }

  async function submitFx(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    fxError = '';
    const fromCode = fxFrom.trim().toUpperCase();
    const toCode = fxTo.trim().toUpperCase();
    const rateNum = Number(fxRateVal.trim());
    if (fromCode.length < 3 || toCode.length < 3) {
      fxError = locale === 'ar'
        ? 'أدخل رمز عملة صالحاً من 3 أحرف على الأقل.'
        : 'Enter valid currency codes (at least 3 letters).';
      return;
    }
    if (fromCode === toCode) {
      fxError = locale === 'ar'
        ? 'عملة المصدر والوجهة يجب أن تكونا مختلفتين.'
        : 'Source and target currencies must differ.';
      return;
    }
    if (!Number.isFinite(rateNum) || rateNum <= 0) {
      fxError = locale === 'ar'
        ? 'سعر الصرف يجب أن يكون رقماً موجباً أكبر من صفر.'
        : 'Exchange rate must be a positive number greater than 0.';
      return;
    }

    let effectiveIso: string | null = null;
    if (fxEffectiveAt.trim()) {
      const parsed = new Date(fxEffectiveAt.trim());
      if (Number.isNaN(parsed.getTime())) {
        fxError = locale === 'ar' ? 'تاريخ السريان غير صالح.' : 'Invalid effective timestamp.';
        return;
      }
      effectiveIso = parsed.toISOString();
    }

    savingFx = true;
    try {
      await runUpsertFxRate(queryClient, {
        from_currency: fromCode,
        to_currency: toCode,
        rate: fxRateVal.trim(),
        effective_at: effectiveIso,
        is_active: fxActive,
        notes: fxNotes.trim() || null,
      });
      fxOpen = false;
      dashboard.notify(locale === 'ar' ? 'تم حفظ سعر الصرف وتسجيله في السجل.' : 'FX rate saved and recorded in history.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : (locale === 'ar' ? 'تعذّر حفظ سعر الصرف.' : 'Failed to save FX rate.');
      fxError = msg;
      dashboard.notify(msg, 'error');
    } finally {
      savingFx = false;
    }
  }

  async function handleDeleteFx(id: string): Promise<void> {
    const ok = window.confirm(
      locale === 'ar'
        ? 'هل أنت متأكد من حذف سعر الصرف هذا؟ قد يؤثر ذلك على حساب الأسعار.'
        : 'Are you sure you want to delete this exchange rate? This may affect price calculations.',
    );
    if (!ok) return;
    try {
      await runDeleteFxRate(queryClient, id);
      dashboard.notify(locale === 'ar' ? 'تم حذف سعر الصرف.' : 'FX rate deleted.');
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذّر حذف سعر الصرف' : 'Failed to delete FX rate'),
        'error',
      );
    }
  }

  function openNewRule(): void {
    ruleEditing = false;
    ruleScope = 'global';
    ruleTarget = '*';
    rulePriority = '';
    ruleEnabled = true;
    ruleDisplayCurrency = 'YER';
    ruleProfitMode = 'markup';
    ruleProfitValue = '20';
    ruleProfitFixed = '';
    ruleFixedExpense = '';
    rulePercentExpense = '';
    ruleTransferFee = '';
    rulePaymentFee = '';
    ruleWarrantyReserve = '';
    ruleOperationalExpenses = [];
    ruleMinProfit = '';
    ruleRoundingStep = '50';
    ruleRoundingMode = 'ceil';
    ruleFixedSellPrice = '';
    ruleError = '';
    ruleOpen = true;
  }

  function openEditRule(r: PricingRuleRecord): void {
    ruleEditing = true;
    ruleScope = r.scope_type;
    ruleTarget = r.scope_target_id;
    rulePriority = String(r.priority);
    ruleEnabled = r.enabled;
    ruleDisplayCurrency = r.display_currency;
    ruleProfitMode = r.profit_mode;
    ruleProfitValue = r.profit_value ?? '';
    ruleProfitFixed = r.profit_fixed ?? '';
    ruleFixedExpense = r.fixed_expense ?? '';
    rulePercentExpense = r.percent_expense ?? '';
    ruleTransferFee = r.transfer_fee_percent ?? '';
    rulePaymentFee = r.payment_fee_percent ?? '';
    ruleWarrantyReserve = r.warranty_reserve_percent ?? '';
    ruleOperationalExpenses = (r.operational_expenses ?? []).map((item) => ({ ...item }));
    ruleMinProfit = r.min_profit ?? '';
    ruleRoundingStep = r.rounding_step ?? '';
    ruleRoundingMode = r.rounding_mode ?? 'round';
    ruleFixedSellPrice = r.fixed_sell_price ?? '';
    ruleError = '';
    ruleOpen = true;
  }

  function addOperationalExpense(): void {
    ruleOperationalExpenses = [
      ...ruleOperationalExpenses,
      { name: '', mode: 'fixed', value: '' },
    ];
  }

  function removeOperationalExpense(idx: number): void {
    ruleOperationalExpenses = ruleOperationalExpenses.filter((_, i) => i !== idx);
  }

  function handleScopeChange(nextScope: PricingScopeType): void {
    ruleScope = nextScope;
    if (nextScope === 'global') ruleTarget = '*';
    else if (nextScope === 'tier') ruleTarget = 'max:10000';
    else if (nextScope === 'category') ruleTarget = categories[0]?.id ?? 'ai';
    else if (nextScope === 'supplier') ruleTarget = kinds[0]?.supplier_kind ?? 'canboso';
    else if (nextScope === 'product') ruleTarget = workspace[0]?.product.id ?? '';
    else if (nextScope === 'offer') ruleTarget = offers[0]?.offer.id ?? '';
    else if (nextScope === 'package' || nextScope === 'manual') ruleTarget = allPackages[0]?.id ?? '';
    else ruleTarget = '';
  }

  async function submitRule(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    ruleError = '';

    const curr = ruleDisplayCurrency.trim().toUpperCase();
    if (curr.length < 3 || !ruleTarget.trim()) {
      ruleError = locale === 'ar'
        ? 'حدّد الهدف وعملة العرض (3 أحرف على الأقل).'
        : 'Specify both scope target and display currency.';
      return;
    }
    if (ruleScope === 'manual') {
      if (!ruleFixedSellPrice.trim() || !isValidNonNegativeDecimal(ruleFixedSellPrice, false)) {
        ruleError = locale === 'ar'
          ? 'أدخل سعر بيع يدوياً ثابتاً أكبر من صفر.'
          : 'Enter a manual fixed sell price greater than 0.';
        return;
      }
    } else if (
      !isValidNonNegativeDecimal(ruleProfitValue)
      || !isValidNonNegativeDecimal(ruleProfitFixed)
      || !isValidNonNegativeDecimal(ruleFixedExpense)
      || !isValidNonNegativeDecimal(rulePercentExpense)
      || !isValidNonNegativeDecimal(ruleTransferFee)
      || !isValidNonNegativeDecimal(rulePaymentFee)
      || !isValidNonNegativeDecimal(ruleWarrantyReserve)
      || !isValidNonNegativeDecimal(ruleMinProfit)
    ) {
      ruleError = locale === 'ar'
        ? 'جميع قيم الربح والمصاريف يجب أن تكون أرقاماً صالحة غير سالبة.'
        : 'All profit, fee, and expense fields must be valid non-negative numbers.';
      return;
    }
    const cleanOps = ruleOperationalExpenses
      .filter((o) => o.name.trim() && o.value.trim())
      .map((o) => ({
        name: o.name.trim(),
        mode: o.mode as OperationalExpenseMode,
        value: o.value.trim(),
      }));
    if (cleanOps.some((o) => !isValidNonNegativeDecimal(o.value))) {
      ruleError = locale === 'ar'
        ? 'جميع بنود المصاريف التشغيلية يجب أن تكون أرقاماً غير سالبة.'
        : 'All operational expense items must be valid non-negative numbers.';
      return;
    }
    if (ruleRoundingStep.trim() && !isValidNonNegativeDecimal(ruleRoundingStep, false)) {
      ruleError = locale === 'ar'
        ? 'خطوة التقريب يجب أن تكون رقماً موجباً أكبر من صفر.'
        : 'Rounding step must be greater than 0 when set.';
      return;
    }

    savingRule = true;
    try {
      await runUpsertPricingRule(queryClient, {
        scope_type: ruleScope,
        scope_target_id: ruleTarget.trim(),
        priority: rulePriority.trim() ? Number(rulePriority) : null,
        enabled: ruleEnabled,
        profit_mode: ruleScope === 'manual' ? 'fixed' : ruleProfitMode,
        profit_value: ruleScope === 'manual' ? null : ruleProfitValue.trim() || null,
        profit_fixed: ruleScope === 'manual' ? null : ruleProfitFixed.trim() || null,
        fixed_expense: ruleFixedExpense.trim() || null,
        percent_expense: rulePercentExpense.trim() || null,
        transfer_fee_percent: ruleTransferFee.trim() || null,
        payment_fee_percent: rulePaymentFee.trim() || null,
        warranty_reserve_percent: ruleWarrantyReserve.trim() || null,
        operational_expenses: cleanOps,
        min_profit: ruleMinProfit.trim() || null,
        rounding_step: ruleRoundingStep.trim() || null,
        rounding_mode: ruleRoundingStep.trim() ? ruleRoundingMode : null,
        fixed_sell_price: ruleScope === 'manual' ? ruleFixedSellPrice.trim() : ruleFixedSellPrice.trim() || null,
        fixed_sell_currency: (ruleScope === 'manual' ? ruleFixedSellPrice.trim() : ruleFixedSellPrice.trim())
          ? curr
          : null,
        display_currency: curr,
      });
      ruleOpen = false;
      dashboard.notify(locale === 'ar' ? 'تم حفظ قاعدة التسعير.' : 'Pricing rule saved.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : (locale === 'ar' ? 'تعذّر حفظ قاعدة التسعير.' : 'Failed to save pricing rule.');
      ruleError = msg;
      dashboard.notify(msg, 'error');
    } finally {
      savingRule = false;
    }
  }

  async function handleDeleteRule(id: string): Promise<void> {
    const ok = window.confirm(
      locale === 'ar'
        ? 'هل أنت متأكد من حذف قاعدة التسعير هذه؟'
        : 'Are you sure you want to delete this pricing rule?',
    );
    if (!ok) return;
    try {
      await runDeletePricingRule(queryClient, id);
      dashboard.notify(locale === 'ar' ? 'تم حذف قاعدة التسعير.' : 'Pricing rule removed.');
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذّر حذف القاعدة' : 'Failed to delete pricing rule'),
        'error',
      );
    }
  }

  async function runSimulator(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    simRunning = true;
    simError = '';
    try {
      simResult = await runSimulatePrice({
        supplier_offer_id: simUseOffer && simOfferId ? simOfferId : null,
        wholesale_cost: simUseOffer && simOfferId ? null : simCost.trim(),
        wholesale_currency: simUseOffer && simOfferId ? null : simCurrency.trim().toUpperCase(),
        price_per: Number(simPricePer) || 1,
        quantity: Number(simQuantity) || 1,
        display_currency: simDisplayCurrency.trim().toUpperCase(),
        category_id: simCategory || null,
        supplier_kind: (simSupplier || null) as SupplierKind | null,
      });
    } catch (err) {
      simResult = null;
      simError = err instanceof Error ? err.message : (locale === 'ar' ? 'فشلت محاكاة التسعير.' : 'Pricing simulation failed.');
    } finally {
      simRunning = false;
    }
  }

  async function runImpactComparison(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    impactError = '';
    const rateTrimmed = impactFxRate.trim();
    if (!rateTrimmed || !isValidNonNegativeDecimal(rateTrimmed, false)) {
      impactError = locale === 'ar'
        ? 'أدخل سعر صرف افتراضي موجب لمعاينة الأثر على الأسعار.'
        : 'Enter a positive candidate FX rate to preview price impact.';
      return;
    }
    impactRunning = true;
    try {
      impactResult = await runComparePricingImpact({
        display_currency: impactDisplayCurrency.trim().toUpperCase(),
        candidate_fx_rate: {
          from_currency: impactFxFrom.trim().toUpperCase(),
          to_currency: impactFxTo.trim().toUpperCase(),
          rate: rateTrimmed,
          is_active: true,
        },
        candidate_rule: null,
      });
    } catch (err) {
      impactResult = null;
      impactError = err instanceof Error ? err.message : (locale === 'ar' ? 'تعذّرت معاينة الأثر.' : 'Impact comparison failed.');
    } finally {
      impactRunning = false;
    }
  }

  function refreshAll(): void {
    void Promise.all([
      fxQuery.refetch(),
      fxHistoryQuery.refetch(),
      rulesQuery.refetch(),
      auditQuery.refetch(),
      overviewQuery.refetch(),
    ]);
  }
</script>

<section class="grid min-w-0 w-full gap-5">
  <CommerceSubnav
    activeTab="pricing"
    {overview}
    {accessDenied}
    title={tr(m.dashboard_commerce_pricing)}
    breadcrumbs={[
      { label: tr(m.dashboard_commerce_console), href: '/' },
      { label: tr(m.dashboard_commerce_pricing) },
    ]}
    onRefresh={refreshAll}
    refreshing={fxQuery.isFetching || rulesQuery.isFetching}
  />

  <div class="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-3">
    <!-- Left 2 Columns: FX Rates & Hierarchical Rules -->
    <div class="grid min-w-0 gap-5 xl:col-span-2">
      <!-- FX Rates -->
      <Card class="min-w-0">
        <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3.5">
          <div class="flex min-w-0 items-center gap-2">
            <Coins size={16} class="shrink-0 text-primary" />
            <CardTitle class="text-base font-semibold">{tr(m.commerce_fx_rates_title)}</CardTitle>
          </div>
          <div class="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onclick={() => (showFxHistory = !showFxHistory)}
              disabled={accessDenied}
            >
              <History size={14} />
              {locale === 'ar'
                ? `سجل الصرف (${formatNumber(fxHistory.length, locale)})`
                : `History (${formatNumber(fxHistory.length, locale)})`}
            </Button>
            <Button size="sm" onclick={openNewFx} disabled={accessDenied}>
              <Plus size={14} />
              {tr(m.commerce_add_fx)}
            </Button>
          </div>
        </CardHeader>
        <CardContent class="p-0">
          {#if fxQuery.isLoading}
            <MulverseLoader
              variant="section"
              size="sm"
              label={locale === 'ar' ? 'جارٍ تحميل أسعار الصرف...' : 'Loading exchange rates...'}
            />
          {:else if fxQuery.isError && !accessDenied}
            <div class="flex flex-col items-center gap-2.5 p-6 text-center text-xs">
              <AlertTriangle size={16} class="text-destructive" />
              <p class="m-0 text-muted-foreground">
                {locale === 'ar' ? 'تعذّر تحميل أسعار الصرف.' : 'Failed to load FX rates.'}
              </p>
              <Button size="xs" variant="outline" onclick={refreshAll}>
                {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
              </Button>
            </div>
          {:else if fxRates.length === 0}
            <p class="m-0 p-6 text-center text-xs text-muted-foreground">
              {locale === 'ar'
                ? 'لا توجد أسعار صرف مضبوطة. النظام لا يفترض قيماً ثابتة — أضف سعر الصرف (مثل USD -> YER) أولاً.'
                : 'No FX rates configured. The engine fails closed without hardcoded defaults — add pairs like USD -> YER first.'}
            </p>
          {:else}
            <div class="overflow-x-auto">
              <table class="w-full text-start text-xs">
                <thead class="border-b border-border/60 bg-muted/40 text-muted-foreground">
                  <tr>
                    <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'الزوج' : 'Pair'}</th>
                    <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'سعر الصرف' : 'Rate'}</th>
                    <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'الحالة' : 'Status'}</th>
                    <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'تاريخ السريان / ملاحظات' : 'Effective / Notes'}</th>
                    <th class="px-4 py-2.5 text-end font-medium">{locale === 'ar' ? 'إجراء' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border/50">
                  {#each fxRates as fx (fx.id)}
                    <tr class="hover:bg-muted/20">
                      <td class="px-4 py-2.5 font-mono font-semibold" dir="ltr">{fx.from_currency} → {fx.to_currency}</td>
                      <td class="dash-nums px-4 py-2.5 font-mono" dir="ltr">{fx.rate}</td>
                      <td class="px-4 py-2.5">
                        <Badge variant={fx.is_active ? 'success' : 'secondary'} class="text-[11px]">
                          {fx.is_active ? (locale === 'ar' ? 'نشط' : 'Active') : (locale === 'ar' ? 'معطّل' : 'Inactive')}
                        </Badge>
                      </td>
                      <td class="px-4 py-2.5 text-muted-foreground">
                        <div>{formatShortDate(fx.effective_at ?? fx.updated_at, locale)}</div>
                        {#if fx.notes}
                          <div class="text-[10.5px]">{fx.notes}</div>
                        {/if}
                      </td>
                      <td class="px-4 py-2.5 text-end">
                        <Button size="xs" variant="ghost" disabled={accessDenied} aria-label={locale === 'ar' ? 'تعديل سعر الصرف' : 'Edit FX rate'} onclick={() => openEditFx(fx)}><Edit3 size={12} /></Button>
                        <Button size="xs" variant="ghost" disabled={accessDenied} aria-label={locale === 'ar' ? 'حذف سعر الصرف' : 'Delete FX rate'} onclick={() => handleDeleteFx(fx.id)}><Trash2 size={12} /></Button>
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          {/if}
          {#if showFxHistory}
            <div class="border-t border-border/60 bg-muted/15 px-4 py-3">
              <div class="mb-2 flex items-center justify-between text-xs font-semibold text-foreground">
                <span>{locale === 'ar' ? 'السجل التاريخي لتعديلات أسعار الصرف' : 'Exchange-Rate Change History'}</span>
                <span class="text-[11px] font-normal text-muted-foreground">{fxHistory.length}</span>
              </div>
              {#if fxHistory.length === 0}
                <p class="m-0 text-xs text-muted-foreground">{locale === 'ar' ? 'لا توجد تغييرات مسجلة بعد.' : 'No FX history entries recorded yet.'}</p>
              {:else}
                <div class="max-h-56 overflow-y-auto">
                  <table class="w-full text-start text-[11px]">
                    <thead class="text-muted-foreground">
                      <tr>
                        <th class="py-1 text-start">{locale === 'ar' ? 'الزوج' : 'Pair'}</th>
                        <th class="py-1 text-start">{locale === 'ar' ? 'التغيير' : 'Change'}</th>
                        <th class="py-1 text-start">{locale === 'ar' ? 'ساري من' : 'Effective'}</th>
                        <th class="py-1 text-start">{locale === 'ar' ? 'سُجل في' : 'Recorded'}</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-border/40">
                      {#each fxHistory as h (h.id)}
                        <tr>
                          <td class="py-1.5 font-mono font-semibold" dir="ltr">{h.from_currency} → {h.to_currency}</td>
                          <td class="py-1.5 font-mono" dir="ltr">
                            {h.previous_rate ? `${h.previous_rate} → ` : ''}<strong class="text-foreground">{h.new_rate}</strong>
                          </td>
                          <td class="py-1.5 text-muted-foreground">{formatShortDate(h.effective_at, locale)}</td>
                          <td class="py-1.5 text-muted-foreground">{formatShortDate(h.recorded_at, locale)}</td>
                        </tr>
                      {/each}
                    </tbody>
                  </table>
                </div>
              {/if}
            </div>
          {/if}
        </CardContent>
      </Card>

      <!-- Hierarchical Pricing Rules -->
      <Card class="min-w-0">
        <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3.5">
          <div class="grid min-w-0 gap-0.5">
            <CardTitle class="text-base font-semibold">{tr(m.commerce_pricing_rules_title)}</CardTitle>
            <p class="m-0 text-[11px] text-muted-foreground">
              {locale === 'ar'
                ? 'أولوية التطبيق: يدوي > باقة > منتج > عرض > فئة > مورد > شريحة تكلفة > عام'
                : 'Precedence: Manual > Package > Product > Offer > Category > Supplier > Cost Tier > Global'}
            </p>
          </div>
          <Button size="sm" onclick={openNewRule} disabled={accessDenied}>
            <Plus size={14} />
            {tr(m.commerce_add_rule)}
          </Button>
        </CardHeader>
        <CardContent class="p-0">
          {#if rulesQuery.isLoading}
            <MulverseLoader
              variant="section"
              size="sm"
              label={locale === 'ar' ? 'جارٍ تحميل قواعد التسعير...' : 'Loading pricing rules...'}
            />
          {:else if rulesQuery.isError && !accessDenied}
            <div class="flex flex-col items-center gap-2.5 p-6 text-center text-xs">
              <AlertTriangle size={16} class="text-destructive" />
              <p class="m-0 text-muted-foreground">
                {locale === 'ar' ? 'تعذّر تحميل قواعد التسعير.' : 'Failed to load pricing rules.'}
              </p>
              <Button size="xs" variant="outline" onclick={refreshAll}>
                {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
              </Button>
            </div>
          {:else if sortedRules.length === 0}
            <p class="m-0 p-6 text-center text-xs text-muted-foreground">
              {locale === 'ar'
                ? 'لا توجد قواعد تسعير مفعلة بعد. أضف قاعدة عامة (*) أو مخصصة للباقات.'
                : 'No pricing rules configured yet. Add a global rule (*) or targeted scope rules.'}
            </p>
          {:else}
            <div class="divide-y divide-border/50">
              {#each sortedRules as r (r.id)}
                <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-muted/20">
                  <div class="grid min-w-0 gap-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <Badge variant="brand" class="text-[11px]">{scopeLabel(r.scope_type, locale)}</Badge>
                      <span class="truncate font-mono text-[11px] font-semibold text-foreground" dir="auto">
                        {resolveRuleTargetLabel(r)}
                      </span>
                      <Badge variant="outline" class="font-mono text-[10px]">{r.display_currency}</Badge>
                      <Badge variant={r.enabled ? 'success' : 'secondary'} class="text-[10px]">
                        {r.enabled ? (locale === 'ar' ? 'مفعّل' : 'On') : (locale === 'ar' ? 'معطّل' : 'Off')}
                      </Badge>
                    </div>
                    <div class="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
                      {#if r.fixed_sell_price}
                        <span class="dash-nums font-mono text-foreground" dir="ltr">
                          {locale === 'ar' ? 'سعر بيع ثابت:' : 'Fixed Sell:'} {r.fixed_sell_price} {r.fixed_sell_currency ?? r.display_currency}
                        </span>
                      {:else}
                        <span>
                          {profitModeLabel(r.profit_mode, locale)}:
                          {#if r.profit_mode === 'fixed'}
                            <strong class="dash-nums font-mono text-foreground" dir="ltr">
                              {r.profit_value ?? r.profit_fixed ?? '0'} {r.display_currency}
                            </strong>
                          {:else}
                            <strong class="dash-nums font-mono text-foreground" dir="ltr">
                              {r.profit_value ?? '0'}%
                            </strong>
                            {#if r.profit_fixed && r.profit_mode === 'percent_plus_fixed'}
                              <strong class="dash-nums font-mono text-foreground" dir="ltr"> + {r.profit_fixed} {r.display_currency}</strong>
                            {/if}
                          {/if}
                        </span>
                      {/if}
                      {#if r.fixed_expense && r.fixed_expense !== '0'}
                        <span>{locale === 'ar' ? 'مصاريف ثابتة:' : 'Fixed Exp:'} <strong class="dash-nums font-mono" dir="ltr">{r.fixed_expense} {r.display_currency}</strong></span>
                      {/if}
                      {#if r.percent_expense && r.percent_expense !== '0'}
                        <span>{locale === 'ar' ? 'نسبة مصاريف:' : 'Exp %:'} <strong class="dash-nums font-mono" dir="ltr">{r.percent_expense}%</strong></span>
                      {/if}
                      {#if r.transfer_fee_percent && r.transfer_fee_percent !== '0'}
                        <span>{locale === 'ar' ? 'رسوم تحويل:' : 'Transfer:'} <strong class="dash-nums font-mono" dir="ltr">{r.transfer_fee_percent}%</strong></span>
                      {/if}
                      {#if r.payment_fee_percent && r.payment_fee_percent !== '0'}
                        <span>{locale === 'ar' ? 'رسوم دفع/صرف:' : 'Payment:'} <strong class="dash-nums font-mono" dir="ltr">{r.payment_fee_percent}%</strong></span>
                      {/if}
                      {#if r.warranty_reserve_percent && r.warranty_reserve_percent !== '0'}
                        <span>{locale === 'ar' ? 'احتياطي ضمان:' : 'Warranty:'} <strong class="dash-nums font-mono" dir="ltr">{r.warranty_reserve_percent}%</strong></span>
                      {/if}
                      {#each r.operational_expenses ?? [] as op (op.name)}
                        <span>{op.name}: <strong class="dash-nums font-mono" dir="ltr">{op.value}{op.mode === 'percent' ? '%' : ` ${r.display_currency}`}</strong></span>
                      {/each}
                      {#if r.min_profit}
                        <span>{locale === 'ar' ? 'أدنى ربح:' : 'Min Profit:'} <strong class="dash-nums font-mono" dir="ltr">{r.min_profit} {r.display_currency}</strong></span>
                      {/if}
                      {#if r.rounding_step}
                        <span>
                          {locale === 'ar' ? 'تقريب:' : 'Round:'}
                          <strong class="dash-nums font-mono" dir="ltr">{r.rounding_step} {r.display_currency}</strong>
                          <span>({roundingModeLabel(r.rounding_mode)})</span>
                        </span>
                      {/if}
                    </div>
                  </div>
                  <div class="flex items-center gap-1">
                    <Button size="xs" variant="outline" disabled={accessDenied} aria-label={locale === 'ar' ? 'تعديل القاعدة' : 'Edit rule'} onclick={() => openEditRule(r)}><Edit3 size={12} /></Button>
                    <Button size="xs" variant="ghost" disabled={accessDenied} aria-label={locale === 'ar' ? 'حذف القاعدة' : 'Delete rule'} onclick={() => handleDeleteRule(r.id)}><Trash2 size={12} /></Button>
                  </div>
                </div>
              {/each}
            </div>
          {/if}
        </CardContent>
      </Card>
    </div>

    <!-- Right Column: Live Decimal Simulator -->
    <Card class="h-fit min-w-0">
      <CardHeader class="border-b border-border/60 px-5 py-3.5">
        <div class="flex items-center gap-2">
          <Calculator size={16} class="shrink-0 text-primary" />
          <CardTitle class="text-base font-semibold">{tr(m.commerce_simulator_title)}</CardTitle>
        </div>
      </CardHeader>
      <CardContent class="grid gap-4 p-4">
        <form class="grid gap-3 text-xs" onsubmit={runSimulator}>
          <label class="flex items-center justify-between rounded-lg border border-border/70 p-2.5">
            <span>{locale === 'ar' ? 'استخدام عرض مورد مزامن' : 'Simulate synced supplier offer'}</span>
            <Switch bind:checked={simUseOffer} />
          </label>

          {#if simUseOffer}
            <div class="grid gap-1">
              <Label for="sim-offer">{locale === 'ar' ? 'عرض المورد' : 'Supplier Offer'}</Label>
              <select
                id="sim-offer"
                aria-label={locale === 'ar' ? 'اختيار عرض المورد للمحاكاة' : 'Select supplier offer'}
                class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                bind:value={simOfferId}
              >
                <option value="">{locale === 'ar' ? '— اختر عرضاً —' : '— Select offer —'}</option>
                {#each offers as item (item.offer.id)}
                  <option value={item.offer.id}>
                    {getSupplierIdentity(item.supplier_kind).name} ({item.supplier_account_label}): {item.offer.name} ({item.offer.wholesale_cost} {item.offer.wholesale_currency})
                  </option>
                {/each}
              </select>
            </div>
          {:else}
            <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div class="grid gap-1">
                <Label for="sim-cost">{locale === 'ar' ? 'سعر الجملة' : 'Wholesale Cost'}</Label>
                <Input id="sim-cost" dir="ltr" bind:value={simCost} />
              </div>
              <div class="grid gap-1">
                <Label for="sim-wcurr">{locale === 'ar' ? 'عملة الجملة' : 'Source Currency'}</Label>
                <Input id="sim-wcurr" dir="ltr" bind:value={simCurrency} />
              </div>
            </div>
          {/if}

          <div class="grid grid-cols-3 gap-2">
            <div class="grid min-w-0 gap-1">
              <Label for="sim-dcurr">{locale === 'ar' ? 'عملة العرض' : 'Display'}</Label>
              <select
                id="sim-dcurr"
                aria-label={locale === 'ar' ? 'عملة العرض للمحاكاة' : 'Display currency'}
                class="flex h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                bind:value={simDisplayCurrency}
              >
                <option value="YER">YER</option>
                <option value="USD">USD</option>
                <option value="SAR">SAR</option>
              </select>
            </div>
            <div class="grid min-w-0 gap-1">
              <Label for="sim-per">{locale === 'ar' ? 'لكل وحدة' : 'Per'}</Label>
              <Input id="sim-per" type="number" min="1" dir="ltr" bind:value={simPricePer} />
            </div>
            <div class="grid min-w-0 gap-1">
              <Label for="sim-qty">{locale === 'ar' ? 'الكمية' : 'Qty'}</Label>
              <Input id="sim-qty" type="number" min="1" dir="ltr" bind:value={simQuantity} />
            </div>
          </div>

          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select aria-label={locale === 'ar' ? 'الفئة' : 'Category'} class="flex h-9 w-full rounded-md border border-input bg-background px-2 text-xs" bind:value={simCategory}>
              <option value="">{locale === 'ar' ? 'الفئة (اختياري)' : 'Category (optional)'}</option>
              {#each categories as c (c.id)}
                <option value={c.id}>{locale === 'ar' ? c.name_ar : c.name_en}</option>
              {/each}
            </select>
            <select aria-label={locale === 'ar' ? 'المورّد' : 'Supplier'} class="flex h-9 w-full rounded-md border border-input bg-background px-2 text-xs" bind:value={simSupplier}>
              <option value="">{locale === 'ar' ? 'المورّد (اختياري)' : 'Supplier (optional)'}</option>
              {#each kinds as k (k.supplier_kind)}
                <option value={k.supplier_kind}>{k.display_name}</option>
              {/each}
            </select>
          </div>

          <Button type="submit" disabled={simRunning || accessDenied || (simUseOffer && !simOfferId)}>
            <Calculator size={14} />
            {simRunning ? '...' : tr(m.commerce_run_simulation)}
          </Button>
        </form>

        {#if simError}
          <div class="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">
            <AlertTriangle size={14} class="mt-0.5 shrink-0" />
            <span>{simError}</span>
          </div>
        {/if}

        {#if simResult}
          <div class="grid gap-2 rounded-xl border border-border/80 bg-muted/25 p-3.5 text-xs">
            {#if simResult.is_loss_warning}
              <div class="flex items-center gap-1.5 rounded-md bg-destructive/15 px-2.5 py-1.5 font-semibold text-destructive">
                <AlertTriangle size={13} />
                <span>{locale === 'ar' ? 'تحذير خسارة: سعر البيع أقل من التكلفة المحملة!' : 'Loss Warning: Sell price is below landed cost!'}</span>
              </div>
            {/if}

            <div class="flex justify-between gap-2">
              <span class="text-muted-foreground">{locale === 'ar' ? 'التكلفة المحولة' : 'Base Display Cost'}</span>
              <span class="text-end font-mono" dir="ltr">
                {simResult.base_cost_display} {simResult.display_currency} (FX {simResult.fx_rate_used} · {simResult.fx_resolution_kind})
              </span>
            </div>
            {#if simResult.fx_rate_effective_at}
              <div class="flex justify-between gap-2 text-[11px] text-muted-foreground">
                <span>{locale === 'ar' ? 'تاريخ سريان سعر الصرف' : 'FX Rate Effective At'}</span>
                <span>{formatShortDate(simResult.fx_rate_effective_at, locale)}</span>
              </div>
            {/if}
            <div class="grid gap-1 rounded-lg border border-border/50 bg-background/60 p-2 text-[11px]">
              <div class="flex justify-between">
                <span class="text-muted-foreground">{locale === 'ar' ? 'مصاريف ثابتة + نسبة' : 'Fixed + % Expenses'}</span>
                <span class="font-mono" dir="ltr">{simResult.fixed_expense} + {simResult.percent_expense_amount}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-muted-foreground">{locale === 'ar' ? 'تحويل + دفع + ضمان' : 'Transfer + Payment + Warranty'}</span>
                <span class="font-mono" dir="ltr">{simResult.transfer_fee_amount} + {simResult.payment_fee_amount ?? '0'} + {simResult.warranty_reserve_amount}</span>
              </div>
              {#each simResult.other_expenses_breakdown ?? [] as item (item.name)}
                <div class="flex justify-between">
                  <span class="text-muted-foreground">{item.name} ({item.configured_value}{item.mode === 'percent' ? '%' : ''})</span>
                  <span class="font-mono" dir="ltr">{item.amount} {simResult.display_currency}</span>
                </div>
              {/each}
              <div class="flex justify-between border-t border-border/40 pt-1 font-medium">
                <span>{locale === 'ar' ? 'إجمالي المصاريف' : 'Total Expenses'}</span>
                <span class="font-mono" dir="ltr">{simResult.total_expenses ?? '0'} {simResult.display_currency}</span>
              </div>
            </div>
            <div class="flex justify-between border-t border-border/60 pt-1.5 font-semibold">
              <span>{locale === 'ar' ? 'التكلفة الإجمالية المحملة' : 'Landed Cost'}</span>
              <span class="font-mono">{simResult.landed_cost} {simResult.display_currency}</span>
            </div>
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <span class="text-muted-foreground">{locale === 'ar' ? 'القاعدة المطبقة' : 'Applied Rule'}</span>
              <span class="font-mono text-end" dir="ltr">
                {scopeLabel(simResult.applied_scope_type, locale)} ({simResult.applied_scope_target_id})
              </span>
            </div>
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <span class="text-muted-foreground">{locale === 'ar' ? 'السعر قبل التقريب' : 'Pre-Rounding'}</span>
              <span class="dash-nums font-mono" dir="ltr">
                {simResult.pre_rounding_price} {simResult.display_currency}
                {simResult.min_profit_guard_applied
                  ? (locale === 'ar' ? ' · (حماية أدنى ربح)' : ' · (Min Profit Guard)')
                  : ''}
              </span>
            </div>
            <div class="flex flex-wrap items-baseline justify-between gap-2 border-t border-border/60 pt-2 text-sm font-bold text-foreground">
              <span>{locale === 'ar' ? 'سعر البيع النهائي' : 'Final Sell Price'}</span>
              <span class="dash-nums font-mono text-primary" dir="ltr">{simResult.sell_price} {simResult.display_currency}</span>
            </div>
            <div class="flex flex-wrap items-baseline justify-between gap-2 text-[11px]">
              <span class="text-muted-foreground">{locale === 'ar' ? 'صافي الربح / النسبة' : 'Net Profit & Margin'}</span>
              <span class="dash-nums font-mono font-semibold text-emerald-600 dark:text-emerald-400" dir="ltr">
                {simResult.net_profit} {simResult.display_currency} · {locale === 'ar' ? `${simResult.actual_markup_percent}% ربح تكلفة · ${simResult.actual_margin_percent}% هامش` : `${simResult.actual_markup_percent}% markup · ${simResult.actual_margin_percent}% margin`}
              </span>
            </div>
          </div>
        {/if}
      </CardContent>
    </Card>
  </div>

  <!-- Before / After Pricing Impact Preview & Pricing Audit History -->
  <div class="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-3">
    <Card class="min-w-0 xl:col-span-2">
      <CardHeader class="border-b border-border/60 px-5 py-3.5">
        <div class="flex items-center gap-2">
          <ArrowLeftRight size={16} class="shrink-0 text-primary" />
          <CardTitle class="text-base font-semibold">
            {locale === 'ar' ? 'معاينة أثر تغيير الصرف قبل الحفظ (قبل / بعد)' : 'Before / After Catalog Price Impact Preview'}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent class="grid gap-4 p-4">
        <form class="flex flex-wrap items-end gap-2.5 text-xs" onsubmit={runImpactComparison}>
          <div class="grid gap-1">
            <Label for="imp-from">{locale === 'ar' ? 'من' : 'From'}</Label>
            <Input id="imp-from" dir="ltr" class="w-20 font-mono" bind:value={impactFxFrom} placeholder="USD" />
          </div>
          <div class="grid gap-1">
            <Label for="imp-to">{locale === 'ar' ? 'إلى' : 'To'}</Label>
            <Input id="imp-to" dir="ltr" class="w-20 font-mono" bind:value={impactFxTo} placeholder="YER" />
          </div>
          <div class="grid gap-1">
            <Label for="imp-rate">{locale === 'ar' ? 'سعر الصرف المقترح' : 'Candidate Rate'}</Label>
            <Input id="imp-rate" dir="ltr" class="w-28 font-mono" bind:value={impactFxRate} placeholder="560" />
          </div>
          <div class="grid gap-1">
            <Label for="imp-curr">{locale === 'ar' ? 'عملة العرض' : 'Display'}</Label>
            <select id="imp-curr" class="h-9 rounded-md border border-input bg-background px-2 text-xs font-mono" bind:value={impactDisplayCurrency}>
              <option value="YER">YER</option>
              <option value="USD">USD</option>
              <option value="SAR">SAR</option>
            </select>
          </div>
          <Button type="submit" size="sm" disabled={impactRunning || accessDenied}>
            {impactRunning ? '...' : (locale === 'ar' ? 'معاينة الأثر' : 'Preview Impact')}
          </Button>
        </form>

        {#if impactError}
          <div class="rounded-lg border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">{impactError}</div>
        {/if}

        {#if impactResult}
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="outline">
              {locale === 'ar' ? `إجمالي الباقات: ${impactResult.total_packages}` : `Total Packages: ${impactResult.total_packages}`}
            </Badge>
            <Badge variant="brand">
              {locale === 'ar' ? `المتأثرة: ${impactResult.changed_packages}` : `Changed: ${impactResult.changed_packages}`}
            </Badge>
            {#if impactResult.loss_warnings_after > 0}
              <Badge variant="failure">
                {locale === 'ar' ? `تحذيرات خسارة: ${impactResult.loss_warnings_after}` : `Loss Warnings: ${impactResult.loss_warnings_after}`}
              </Badge>
            {/if}
          </div>
          {#if impactResult.rows.length > 0}
            <div class="max-h-64 overflow-auto rounded-lg border border-border/60">
              <table class="w-full text-start text-xs">
                <thead class="border-b border-border/60 bg-muted/40 text-muted-foreground">
                  <tr>
                    <th class="px-3 py-2 text-start">{locale === 'ar' ? 'الباقة' : 'Package'}</th>
                    <th class="px-3 py-2 text-end">{locale === 'ar' ? 'قبل' : 'Before'}</th>
                    <th class="px-3 py-2 text-end">{locale === 'ar' ? 'بعد' : 'After'}</th>
                    <th class="px-3 py-2 text-end">{locale === 'ar' ? 'الفرق' : 'Delta'}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border/40">
                  {#each impactResult.rows as row (row.package_id)}
                    <tr>
                      <td class="px-3 py-2">
                        <div class="font-medium">{locale === 'ar' ? row.product_name_ar : row.product_name_en}</div>
                        <div class="text-[10.5px] text-muted-foreground">{locale === 'ar' ? row.package_name_ar : row.package_name_en}</div>
                      </td>
                      <td class="px-3 py-2 text-end font-mono" dir="ltr">
                        {row.before ? `${row.before.sell_price} ${row.before.display_currency}` : (row.before_error ?? '—')}
                      </td>
                      <td class="px-3 py-2 text-end font-mono font-semibold" dir="ltr">
                        {row.after ? `${row.after.sell_price} ${row.after.display_currency}` : (row.after_error ?? '—')}
                      </td>
                      <td class="px-3 py-2 text-end font-mono" dir="ltr">
                        {row.price_delta ?? '0'}
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          {/if}
        {/if}
      </CardContent>
    </Card>

    <Card class="h-fit min-w-0">
      <CardHeader class="border-b border-border/60 px-5 py-3.5">
        <div class="flex items-center gap-2">
          <History size={16} class="shrink-0 text-primary" />
          <CardTitle class="text-base font-semibold">
            {locale === 'ar' ? 'سجل تدقيق التسعير والصرف' : 'Pricing & FX Audit Trail'}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent class="p-0">
        {#if pricingAuditEvents.length === 0}
          <p class="m-0 p-5 text-center text-xs text-muted-foreground">
            {locale === 'ar' ? 'لا توجد أحداث تسعير حديثة.' : 'No recent pricing or FX audit events.'}
          </p>
        {:else}
          <div class="divide-y divide-border/50 text-xs">
            {#each pricingAuditEvents as ev (ev.id)}
              <div class="grid gap-0.5 px-4 py-2.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-mono text-[11px] font-semibold text-foreground">{ev.event_type}</span>
                  <span class="text-[10.5px] text-muted-foreground">{formatShortDate(ev.timestamp, locale)}</span>
                </div>
                {#if ev.details}
                  <p class="m-0 line-clamp-2 font-mono text-[10.5px] text-muted-foreground" dir="ltr">{ev.details}</p>
                {/if}
              </div>
            {/each}
          </div>
        {/if}
      </CardContent>
    </Card>
  </div>
</section>

<!-- FX Sheet -->
<Sheet bind:open={fxOpen}>
  <SheetContent side="end" class="flex max-w-md flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="flex-row items-center justify-between border-b border-border px-5 py-3.5">
      <SheetTitle class="text-base font-semibold">
        {fxEditing ? (locale === 'ar' ? 'تعديل سعر الصرف' : 'Edit FX Rate') : tr(m.commerce_add_fx)}
      </SheetTitle>
      <Button
        variant="ghost"
        size="icon"
        aria-label={locale === 'ar' ? 'إغلاق نافذة سعر الصرف' : 'Close FX rate dialog'}
        onclick={() => (fxOpen = false)}
      >
        <X size={15} />
      </Button>
    </SheetHeader>
    <form class="grid gap-4 overflow-y-auto p-5" onsubmit={submitFx}>
      {#if fxError}
        <div class="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">
          <AlertTriangle size={14} class="mt-0.5 shrink-0" />
          <span>{fxError}</span>
        </div>
      {/if}
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="grid gap-1.5">
          <Label for="fx-from">{locale === 'ar' ? 'من العملة' : 'From Currency'}</Label>
          <Input id="fx-from" dir="ltr" required disabled={fxEditing} bind:value={fxFrom} placeholder="USD" />
        </div>
        <div class="grid gap-1.5">
          <Label for="fx-to">{locale === 'ar' ? 'إلى العملة' : 'To Currency'}</Label>
          <Input id="fx-to" dir="ltr" required disabled={fxEditing} bind:value={fxTo} placeholder="YER" />
        </div>
      </div>
      <div class="grid gap-1.5">
        <Label for="fx-rate">{locale === 'ar' ? 'السعر (1 من = X إلى)' : 'Exchange Rate (1 From = X To)'}</Label>
        <Input id="fx-rate" dir="ltr" required bind:value={fxRateVal} placeholder="550" />
      </div>
      <div class="grid gap-1.5">
        <Label for="fx-eff">{locale === 'ar' ? 'تاريخ السريان (اختياري)' : 'Effective Timestamp (optional)'}</Label>
        <Input id="fx-eff" type="datetime-local" dir="ltr" bind:value={fxEffectiveAt} />
      </div>
      <div class="grid gap-1.5">
        <Label for="fx-notes">{locale === 'ar' ? 'ملاحظات' : 'Notes'}</Label>
        <Input id="fx-notes" bind:value={fxNotes} />
      </div>
      <label class="flex items-center justify-between rounded-lg border border-border/70 p-3 text-xs">
        <span>{locale === 'ar' ? 'سعر صرف نشط' : 'Rate Active'}</span>
        <Switch bind:checked={fxActive} />
      </label>
      <div class="flex justify-end gap-2">
        <Button type="button" variant="outline" onclick={() => (fxOpen = false)}>{tr(m.dashboard_cancel)}</Button>
        <Button type="submit" disabled={savingFx}>{savingFx ? '...' : (fxEditing ? (locale === 'ar' ? 'تحديث السعر' : 'Update FX Rate') : tr(m.commerce_add_fx))}</Button>
      </div>
    </form>
  </SheetContent>
</Sheet>

<!-- Pricing Rule Sheet -->
<Sheet bind:open={ruleOpen}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="flex-row items-center justify-between border-b border-border px-5 py-3.5">
      <SheetTitle class="text-base font-semibold">
        {ruleEditing ? (locale === 'ar' ? 'تعديل قاعدة التسعير' : 'Edit Pricing Rule') : tr(m.commerce_add_rule)}
      </SheetTitle>
      <Button
        variant="ghost"
        size="icon"
        aria-label={locale === 'ar' ? 'إغلاق نافذة قاعدة التسعير' : 'Close pricing rule dialog'}
        onclick={() => (ruleOpen = false)}
      >
        <X size={15} />
      </Button>
    </SheetHeader>
    <form class="grid gap-4 overflow-y-auto p-5" onsubmit={submitRule}>
      {#if ruleError}
        <div class="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">
          <AlertTriangle size={14} class="mt-0.5 shrink-0" />
          <span>{ruleError}</span>
        </div>
      {/if}

      <div class="grid gap-3 rounded-xl border border-border/60 bg-muted/20 p-3.5">
        <div class="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {locale === 'ar' ? '١. النطاق والعملة' : '1. Scope & Target'}
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div class="grid gap-1.5">
            <Label for="r-scope">{locale === 'ar' ? 'نطاق القاعدة' : 'Scope'}</Label>
            <select
              id="r-scope"
              aria-label={locale === 'ar' ? 'نطاق القاعدة' : 'Rule scope'}
              class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
              value={ruleScope}
              onchange={(e) => handleScopeChange(e.currentTarget.value as PricingScopeType)}
            >
              <option value="global">{scopeLabel('global', locale)}</option>
              <option value="tier">{scopeLabel('tier', locale)}</option>
              <option value="supplier">{scopeLabel('supplier', locale)}</option>
              <option value="category">{scopeLabel('category', locale)}</option>
              <option value="offer">{scopeLabel('offer', locale)}</option>
              <option value="product">{scopeLabel('product', locale)}</option>
              <option value="package">{scopeLabel('package', locale)}</option>
              <option value="manual">{scopeLabel('manual', locale)}</option>
            </select>
          </div>

          <div class="grid gap-1.5">
            <Label for="r-target">{locale === 'ar' ? 'الهدف (Target)' : 'Scope Target'}</Label>
            {#if ruleScope === 'category'}
              <select id="r-target" aria-label={locale === 'ar' ? 'الفئة المستهدفة' : 'Target category'} class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={ruleTarget}>
                {#each categories as c (c.id)}<option value={c.id}>{locale === 'ar' ? c.name_ar : c.name_en} ({c.id})</option>{/each}
              </select>
            {:else if ruleScope === 'supplier'}
              <select id="r-target" aria-label={locale === 'ar' ? 'المورّد أو الحساب المستهدف' : 'Target supplier or account'} class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={ruleTarget}>
                {#each kinds as k (k.supplier_kind)}<option value={k.supplier_kind}>{k.display_name}</option>{/each}
                {#each accounts as acc (acc.id)}
                  <option value={`account:${acc.id}`}>
                    {locale === 'ar' ? `حساب: ${getSupplierIdentity(acc.supplier_kind).name} · ${acc.account_label}` : `Account: ${getSupplierIdentity(acc.supplier_kind).name} · ${acc.account_label}`}
                  </option>
                {/each}
              </select>
            {:else if ruleScope === 'product'}
              <select id="r-target" aria-label={locale === 'ar' ? 'المنتج المستهدف' : 'Target product'} class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={ruleTarget}>
                {#each workspace as w (w.product.id)}<option value={w.product.id}>{locale === 'ar' ? w.product.name_ar : w.product.name_en}</option>{/each}
              </select>
            {:else if ruleScope === 'offer'}
              <select id="r-target" aria-label={locale === 'ar' ? 'عرض المورد المستهدف' : 'Target supplier offer'} class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={ruleTarget}>
                {#each offers as o (o.offer.id)}
                  <option value={o.offer.id}>
                    {getSupplierIdentity(o.supplier_kind).name} ({o.supplier_account_label}): {o.offer.name} — {o.offer.wholesale_cost} {o.offer.wholesale_currency}
                  </option>
                {/each}
              </select>
            {:else if ruleScope === 'package' || ruleScope === 'manual'}
              <select id="r-target" aria-label={locale === 'ar' ? 'الباقة المستهدفة' : 'Target package'} class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={ruleTarget}>
                {#each allPackages as p (p.id)}<option value={p.id}>{p.label}</option>{/each}
              </select>
            {:else}
              <Input id="r-target" dir="ltr" required disabled={ruleScope === 'global'} bind:value={ruleTarget} placeholder={ruleScope === 'tier' ? 'max:10000' : '*'} />
            {/if}
          </div>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div class="grid gap-1.5">
            <Label for="r-curr">{locale === 'ar' ? 'عملة التسعير والعرض' : 'Display Currency'}</Label>
            <Input id="r-curr" dir="ltr" required bind:value={ruleDisplayCurrency} placeholder="YER" />
          </div>
          <div class="grid gap-1.5">
            <Label for="r-pri">{locale === 'ar' ? 'الأولوية' : 'Priority'}</Label>
            <Input id="r-pri" dir="ltr" type="number" bind:value={rulePriority} placeholder={locale === 'ar' ? 'تلقائي' : 'Auto'} />
          </div>
        </div>
      </div>

      <div class="grid gap-3 rounded-xl border border-border/60 bg-muted/20 p-3.5">
        <div class="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {locale === 'ar' ? '٢. آلية الربح' : '2. Profit Strategy'}
        </div>
        {#if ruleScope === 'manual'}
          <div class="grid gap-1.5">
            <Label for="r-fsell">
              {locale === 'ar' ? `سعر البيع اليدوي الثابت (${ruleCurrencyLabel})` : `Manual Fixed Sell Price (${ruleCurrencyLabel})`}
            </Label>
            <div class="relative">
              <Input id="r-fsell" class="pe-14 font-mono" dir="ltr" required bind:value={ruleFixedSellPrice} placeholder="7500" />
              <span class="pointer-events-none absolute inset-y-0 end-3 flex items-center font-mono text-[11px] text-muted-foreground">{ruleCurrencyLabel}</span>
            </div>
          </div>
        {:else}
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div class="grid gap-1.5 sm:col-span-2">
              <Label for="r-pmode">{locale === 'ar' ? 'وضع الربح' : 'Profit Mode'}</Label>
              <select id="r-pmode" aria-label={locale === 'ar' ? 'وضع الربح' : 'Profit mode'} class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={ruleProfitMode}>
                <option value="markup">{profitModeLabel('markup', locale)}</option>
                <option value="margin">{profitModeLabel('margin', locale)}</option>
                <option value="fixed">{profitModeLabel('fixed', locale)}</option>
                <option value="percent_plus_fixed">{profitModeLabel('percent_plus_fixed', locale)}</option>
              </select>
            </div>
            <div class="grid gap-1.5">
              <Label for="r-pval">
                {ruleProfitMode === 'fixed'
                  ? (locale === 'ar' ? `المبلغ (${ruleCurrencyLabel})` : `Amount (${ruleCurrencyLabel})`)
                  : (locale === 'ar' ? 'النسبة (%)' : 'Rate (%)')}
              </Label>
              <div class="relative">
                <Input id="r-pval" class="pe-14 font-mono" dir="ltr" bind:value={ruleProfitValue} placeholder={ruleProfitMode === 'fixed' ? '500' : '20'} />
                <span class="pointer-events-none absolute inset-y-0 end-3 flex items-center font-mono text-[11px] text-muted-foreground">
                  {ruleProfitMode === 'fixed' ? ruleCurrencyLabel : '%'}
                </span>
              </div>
            </div>
          </div>
          {#if ruleProfitMode === 'fixed' || ruleProfitMode === 'percent_plus_fixed'}
            <div class="grid gap-1.5">
              <Label for="r-pfixed">
                {locale === 'ar' ? `مبلغ ربح ثابت إضافي (${ruleCurrencyLabel})` : `Fixed Profit Amount (${ruleCurrencyLabel})`}
              </Label>
              <div class="relative">
                <Input id="r-pfixed" class="pe-14 font-mono" dir="ltr" bind:value={ruleProfitFixed} placeholder="500" />
                <span class="pointer-events-none absolute inset-y-0 end-3 flex items-center font-mono text-[11px] text-muted-foreground">{ruleCurrencyLabel}</span>
              </div>
            </div>
          {/if}
        {/if}
      </div>

      <div class="grid gap-3 rounded-xl border border-border/60 bg-muted/20 p-3.5">
        <div class="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {locale === 'ar' ? '٣. المصاريف والاحتياطيات' : '3. Expenses & Reserves'}
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div class="grid gap-1">
            <Label for="r-fexp">{locale === 'ar' ? `مصاريف ثابتة (${ruleCurrencyLabel})` : `Fixed Exp (${ruleCurrencyLabel})`}</Label>
            <div class="relative">
              <Input id="r-fexp" class="pe-12 font-mono" dir="ltr" bind:value={ruleFixedExpense} placeholder="0" />
              <span class="pointer-events-none absolute inset-y-0 end-2.5 flex items-center font-mono text-[10.5px] text-muted-foreground">{ruleCurrencyLabel}</span>
            </div>
          </div>
          <div class="grid gap-1">
            <Label for="r-pexp">{locale === 'ar' ? 'مصاريف (%)' : 'Exp (%)'}</Label>
            <div class="relative">
              <Input id="r-pexp" class="pe-8 font-mono" dir="ltr" bind:value={rulePercentExpense} placeholder="0" />
              <span class="pointer-events-none absolute inset-y-0 end-2.5 flex items-center font-mono text-[11px] text-muted-foreground">%</span>
            </div>
          </div>
          <div class="grid gap-1">
            <Label for="r-tx">{locale === 'ar' ? 'تحويل (%)' : 'Transfer (%)'}</Label>
            <div class="relative">
              <Input id="r-tx" class="pe-8 font-mono" dir="ltr" bind:value={ruleTransferFee} placeholder="0" />
              <span class="pointer-events-none absolute inset-y-0 end-2.5 flex items-center font-mono text-[11px] text-muted-foreground">%</span>
            </div>
          </div>
          <div class="grid gap-1">
            <Label for="r-pay">{locale === 'ar' ? 'دفع/صرف (%)' : 'Payment (%)'}</Label>
            <div class="relative">
              <Input id="r-pay" class="pe-8 font-mono" dir="ltr" bind:value={rulePaymentFee} placeholder="0" />
              <span class="pointer-events-none absolute inset-y-0 end-2.5 flex items-center font-mono text-[11px] text-muted-foreground">%</span>
            </div>
          </div>
          <div class="grid gap-1">
            <Label for="r-war">{locale === 'ar' ? 'احتياطي ضمان (%)' : 'Warranty (%)'}</Label>
            <div class="relative">
              <Input id="r-war" class="pe-8 font-mono" dir="ltr" bind:value={ruleWarrantyReserve} placeholder="0" />
              <span class="pointer-events-none absolute inset-y-0 end-2.5 flex items-center font-mono text-[11px] text-muted-foreground">%</span>
            </div>
          </div>
        </div>

        <!-- Configurable Operational Expense Line Items (Zero Double-Counting) -->
        <div class="grid gap-2 border-t border-border/50 pt-2.5 text-xs">
          <div class="flex items-center justify-between">
            <span class="font-medium text-foreground">{locale === 'ar' ? 'مصاريف تشغيلية مخصصة (بند بند)' : 'Custom Operational Expenses'}</span>
            <Button type="button" size="xs" variant="outline" onclick={addOperationalExpense}>
              <Plus size={11} />
              {locale === 'ar' ? 'إضافة مصروف' : 'Add Expense'}
            </Button>
          </div>
          {#each ruleOperationalExpenses as op, idx (idx)}
            <div class="grid grid-cols-1 gap-2 sm:grid-cols-6">
              <Input class="sm:col-span-3" placeholder={locale === 'ar' ? 'اسم المصروف (مثال: دعم فني)' : 'Expense label (e.g. Support)'} bind:value={op.name} />
              <select class="h-9 rounded-md border border-input bg-background px-2 text-xs sm:col-span-1" bind:value={op.mode}>
                <option value="fixed">{ruleCurrencyLabel}</option>
                <option value="percent">%</option>
              </select>
              <div class="flex items-center gap-1 sm:col-span-2">
                <Input dir="ltr" class="font-mono" placeholder="0" bind:value={op.value} />
                <Button type="button" size="xs" variant="ghost" aria-label="Remove operational expense" onclick={() => removeOperationalExpense(idx)}>
                  <Trash2 size={12} />
                </Button>
              </div>
            </div>
          {/each}
        </div>
      </div>

      <div class="grid gap-3 rounded-xl border border-border/60 bg-muted/20 p-3.5">
        <div class="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {locale === 'ar' ? '٤. الحد الأدنى والتقريب' : '4. Floor & Rounding'}
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div class="grid gap-1">
            <Label for="r-minp">{locale === 'ar' ? `أدنى ربح (${ruleCurrencyLabel})` : `Min Profit (${ruleCurrencyLabel})`}</Label>
            <div class="relative">
              <Input id="r-minp" class="pe-12 font-mono" dir="ltr" bind:value={ruleMinProfit} placeholder="0" />
              <span class="pointer-events-none absolute inset-y-0 end-2.5 flex items-center font-mono text-[10.5px] text-muted-foreground">{ruleCurrencyLabel}</span>
            </div>
          </div>
          <div class="grid gap-1">
            <Label for="r-rstep">{locale === 'ar' ? `خطوة التقريب (${ruleCurrencyLabel})` : `Round Step (${ruleCurrencyLabel})`}</Label>
            <div class="relative">
              <Input id="r-rstep" class="pe-12 font-mono" dir="ltr" bind:value={ruleRoundingStep} placeholder="50" />
              <span class="pointer-events-none absolute inset-y-0 end-2.5 flex items-center font-mono text-[10.5px] text-muted-foreground">{ruleCurrencyLabel}</span>
            </div>
          </div>
          <div class="grid gap-1">
            <Label for="r-rmode">{locale === 'ar' ? 'وضع التقريب' : 'Round Mode'}</Label>
            <select id="r-rmode" aria-label={locale === 'ar' ? 'وضع التقريب' : 'Rounding mode'} class="flex h-9 w-full rounded-md border border-input bg-background px-2 text-xs" bind:value={ruleRoundingMode}>
              <option value="round">{locale === 'ar' ? 'أقرب قيمة' : 'Nearest'}</option>
              <option value="ceil">{locale === 'ar' ? 'للأعلى (Ceil)' : 'Ceil (Up)'}</option>
              <option value="floor">{locale === 'ar' ? 'للأسفل (Floor)' : 'Floor (Down)'}</option>
            </select>
          </div>
        </div>
      </div>

      <label class="flex items-center justify-between rounded-lg border border-border/70 p-3 text-xs">
        <span>{locale === 'ar' ? 'تفعيل القاعدة' : 'Rule Enabled'}</span>
        <Switch bind:checked={ruleEnabled} />
      </label>

      <div class="flex justify-end gap-2">
        <Button type="button" variant="outline" onclick={() => (ruleOpen = false)}>{tr(m.dashboard_cancel)}</Button>
        <Button type="submit" disabled={savingRule}>
          {savingRule ? '...' : (ruleEditing ? (locale === 'ar' ? 'تحديث القاعدة' : 'Update Rule') : tr(m.commerce_add_rule))}
        </Button>
      </div>
    </form>
  </SheetContent>
</Sheet>
