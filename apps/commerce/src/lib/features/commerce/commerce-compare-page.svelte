<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { getContext } from 'svelte';
  import { createQuery } from '@tanstack/svelte-query';
  import {
    AlertTriangle,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Eye,
    GitCompareArrows,
    Layers,
    Pin,
    PinOff,
    Search,
    ShieldAlert,
    Sparkles,
    X,
  } from '@lucide/svelte';
  import type {
    SupplierAccountSummary,
    SupplierKind,
    SupplierOfferAdminDto,
  } from '#lib/commerce-sdk/index.js';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Tabs, TabsContent, TabsList, TabsTrigger } from '@mulverse/ui/components/ui/tabs';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import {
    commerceOffersQueryOptions,
    commerceOverviewQueryOptions,
    isCommerceForbidden,
    supplierAccountsQueryOptions,
  } from '#lib/commerce-queries.js';
  import { m } from '#lib/paraglide/messages.js';
  import MulverseLoader from '#lib/components/mulverse-loader.svelte';
  import BrandMark from './brand-mark.svelte';
  import CommerceSubnav from './commerce-subnav.svelte';
  import OfferDetailSheet from './offer-detail-sheet.svelte';
  import SupplierMark from './supplier-mark.svelte';
  import {
    activationLabel,
    classificationBadgeVariant,
    classificationLabel,
    deliveryModeLabel,
    formatDurationText,
    formatNumber,
    formatPriceAmount,
    formatShortDate,
    formatStockSummary,
    formatWarrantyBadge,
    getSupplierIdentity,
    numericCost,
    SUPPLIER_ORDER,
  } from './commerce-utils.js';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const locale = $derived(dashboard.state.locale.current);
  const darkTheme = $derived(dashboard.state.darkTheme);

  function tr(fn: () => string): string {
    void locale;
    return fn();
  }

  const overviewQuery = createQuery(() => commerceOverviewQueryOptions());
  const accountsQuery = createQuery(() => supplierAccountsQueryOptions());
  const offersQuery = createQuery(() =>
    commerceOffersQueryOptions({ includeExcluded: false, limit: 5000 }),
  );

  const overview = $derived(overviewQuery.data);
  const accounts = $derived(accountsQuery.data ?? []);
  const allOffers = $derived(offersQuery.data ?? []);

  const accountById = $derived(new Map<string, SupplierAccountSummary>(accounts.map((a) => [a.id, a])));
  const offerById = $derived(new Map<string, SupplierOfferAdminDto>(allOffers.map((o) => [o.offer.id, o])));

  const accessDenied = $derived(
    isCommerceForbidden(overviewQuery.error) || isCommerceForbidden(offersQuery.error),
  );

  // Pinned comparison matrix state (max 6 side-by-side columns)
  let pinnedIds = $state<string[]>([]);
  let activeTab = $state<'families' | 'unmatched'>('families');
  let selectedFamily = $state('');
  let familySearch = $state('');
  let searchText = $state('');
  let debouncedSearch = $state('');
  let supplierFilter = $state<SupplierKind | ''>('');
  let currencyFilter = $state('');
  let onlyAvailable = $state(false);
  let sortBy = $state<'price_asc' | 'price_desc' | 'supplier' | 'stock_desc'>('price_asc');
  let familyPage = $state(1);
  let unmatchedPage = $state(1);
  const pageSize = 25;

  $effect(() => {
    const value = searchText;
    const timer = setTimeout(() => {
      debouncedSearch = value;
    }, 150);
    return () => clearTimeout(timer);
  });

  let detailOffer = $state<SupplierOfferAdminDto | null>(null);
  let detailOpen = $state(false);
  let consumedUrlParams = $state('');

  // Sync deep-link query params (?pin=..., ?brand=..., ?supplier=...)
  $effect(() => {
    const key = page.url.search;
    if (key === consumedUrlParams || allOffers.length === 0) return;
    consumedUrlParams = key;

    const pin = page.url.searchParams.get('pin');
    const brand = page.url.searchParams.get('brand');
    const sup = page.url.searchParams.get('supplier');

    if (sup && SUPPLIER_ORDER.includes(sup as SupplierKind)) {
      supplierFilter = sup as SupplierKind;
    }

    if (pin && offerById.has(pin)) {
      const target = offerById.get(pin);
      if (!pinnedIds.includes(pin)) {
        pinnedIds = [...pinnedIds, pin].slice(0, 6);
      }
      if (target?.suggested_brand_slug) {
        selectedFamily = target.suggested_brand_slug;
        activeTab = 'families';
      } else {
        activeTab = 'unmatched';
        if (target) searchText = target.offer.name.slice(0, 24);
      }
    } else if (brand) {
      selectedFamily = brand;
      activeTab = 'families';
    }
  });

  const pinnedOffers = $derived(
    pinnedIds
      .map((id) => offerById.get(id))
      .filter((x): x is SupplierOfferAdminDto => Boolean(x)),
  );

  // Compatibility diagnostics across pinned offers (strict commercial comparison!)
  const compatibilityReport = $derived.by(() => {
    if (pinnedOffers.length < 2) return null;
    const currencies = [...new Set(pinnedOffers.map((p) => p.offer.wholesale_currency))];
    const durations = [
      ...new Set(
        pinnedOffers.map((p) => `${p.offer.duration_value ?? 'none'}:${p.offer.duration_unit ?? 'none'}`),
      ),
    ];
    const activations = [...new Set(pinnedOffers.map((p) => p.offer.activation_mode))];
    const classifications = [...new Set(pinnedOffers.map((p) => p.offer.product_classification))];
    const deliveries = [...new Set(pinnedOffers.map((p) => p.offer.delivery_mode ?? 'unspecified'))];
    const warranties = [
      ...new Set(
        pinnedOffers.map(
          (p) => `${p.offer.warranty_days ?? 'none'}:${p.offer.warranty_kind ?? ''}:${p.offer.warranty_summary ?? ''}`,
        ),
      ),
    ];

    // Lowest price ONLY when all comparable available items share a currency
    const lowestByCurrency = new Map<string, { min: number; ids: Set<string> }>();
    for (const p of pinnedOffers) {
      if (!p.offer.is_available || p.offer.is_excluded) continue;
      const c = p.offer.wholesale_currency;
      const cost = numericCost(p.offer.wholesale_cost);
      if (!Number.isFinite(cost)) continue;
      const cur = lowestByCurrency.get(c);
      if (!cur || cost < cur.min) {
        lowestByCurrency.set(c, { min: cost, ids: new Set([p.offer.id]) });
      } else if (cost === cur.min) {
        cur.ids.add(p.offer.id);
      }
    }

    const bestOfferIds = new Set<string>();
    for (const [currency, entry] of lowestByCurrency.entries()) {
      const sameCurrencyAvailableCount = pinnedOffers.filter(
        (p) => p.offer.is_available && !p.offer.is_excluded && p.offer.wholesale_currency === currency,
      ).length;
      if (sameCurrencyAvailableCount >= 2) {
        for (const id of entry.ids) bestOfferIds.add(id);
      }
    }

    const warnings: Array<{ en: string; ar: string }> = [];
    if (classifications.length > 1) {
      warnings.push({
        en: 'Different product classifications (e.g. Digital Subscription vs API Proxy or Official Credit) — do not merge under one package.',
        ar: 'تصنيفات منتجات مختلفة (مثل اشتراك رقمي مقابل خدمة API بروكسي أو رصيد رسمي) — لا يجوز دمجها في باقة واحدة.',
      });
    }
    if (durations.length > 1) {
      warnings.push({
        en: 'Duration differs across pinned offers — verify exact subscription length before comparing prices.',
        ar: 'المدة تختلف بين العروض المثبتة — تحقق من طول الاشتراك الفعلي قبل مقارنة السعر.',
      });
    }
    if (activations.length > 1) {
      warnings.push({
        en: 'Activation method differs (e.g. Full Account vs Shared Seat vs Code) — commercial value is not equivalent.',
        ar: 'طريقة التفعيل تختلف (مثل حساب كامل مقابل مقعد مشترك أو كود) — القيمة التجارية غير متكافئة.',
      });
    }
    if (currencies.length > 1) {
      warnings.push({
        en: `Mixed supplier currencies (${currencies.join(', ')}) — apply active FX rates before comparing nominal numbers.`,
        ar: `عملات موردين متعددة (${currencies.join('، ')}) — طبّق أسعار الصرف المعتمدة قبل مقارنة الأرقام الاسمية.`,
      });
    }
    if (warranties.length > 1) {
      warnings.push({
        en: 'Warranty coverage differs across pinned offers — review warranty terms and descriptions.',
        ar: 'شروط الضمان تختلف بين العروض المثبتة — راجع مدة الضمان والوصف بعناية.',
      });
    }

    return {
      sameCurrency: currencies.length === 1,
      sameDuration: durations.length === 1,
      sameActivation: activations.length === 1,
      sameDelivery: deliveries.length === 1,
      sameClassification: classifications.length === 1,
      sameWarranty: warranties.length === 1,
      warnings,
      bestOfferIds,
    };
  });

  const activeSuppliersInData = $derived(
    SUPPLIER_ORDER.filter((k) => allOffers.some((o) => o.supplier_kind === k)),
  );
  const activeCurrenciesInData = $derived(
    [...new Set(allOffers.map((o) => o.offer.wholesale_currency))].sort(),
  );

  // Build recognized product families (ONLY grouping offers that matched a real brand slug)
  type BrandFamilyGroup = {
    slug: string;
    offers: SupplierOfferAdminDto[];
    supplierKinds: SupplierKind[];
    availableCount: number;
    currencies: string[];
  };

  const brandFamilies = $derived.by<BrandFamilyGroup[]>(() => {
    const map = new Map<string, SupplierOfferAdminDto[]>();
    for (const item of allOffers) {
      if (!item.suggested_brand_slug) continue;
      const list = map.get(item.suggested_brand_slug) ?? [];
      list.push(item);
      map.set(item.suggested_brand_slug, list);
    }
    const groups: BrandFamilyGroup[] = [];
    for (const [slug, offers] of map.entries()) {
      const kindsSet = new Set(offers.map((o) => o.supplier_kind));
      const currenciesSet = new Set(offers.map((o) => o.offer.wholesale_currency));
      groups.push({
        slug,
        offers,
        supplierKinds: [...kindsSet],
        availableCount: offers.filter((o) => o.offer.is_available).length,
        currencies: [...currenciesSet].sort(),
      });
    }
    return groups.sort(
      (a, b) => b.supplierKinds.length - a.supplierKinds.length || b.offers.length - a.offers.length,
    );
  });

  const visibleFamilies = $derived.by(() => {
    const q = familySearch.trim().toLowerCase();
    return brandFamilies.filter((f) => (!q ? true : f.slug.toLowerCase().includes(q)));
  });

  $effect(() => {
    if (!selectedFamily && brandFamilies.length > 0) {
      selectedFamily = brandFamilies[0].slug;
    }
  });

  function applyOfferFilters(list: SupplierOfferAdminDto[]): SupplierOfferAdminDto[] {
    const q = debouncedSearch.trim().toLowerCase();
    const filtered = list.filter((item) => {
      if (supplierFilter && item.supplier_kind !== supplierFilter) return false;
      if (currencyFilter && item.offer.wholesale_currency !== currencyFilter) return false;
      if (onlyAvailable && !item.offer.is_available) return false;
      if (q) {
        const hay = `${item.offer.name} ${item.offer.external_product_id} ${item.offer.description ?? ''} ${item.supplier_account_label} ${item.supplier_kind}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'price_desc':
          return numericCost(b.offer.wholesale_cost) - numericCost(a.offer.wholesale_cost);
        case 'supplier':
          return (
            a.supplier_kind.localeCompare(b.supplier_kind)
            || a.supplier_account_label.localeCompare(b.supplier_account_label)
          );
        case 'stock_desc': {
          const sa = a.offer.is_available ? (a.offer.stock_quantity ?? 1_000_000) : -1;
          const sb = b.offer.is_available ? (b.offer.stock_quantity ?? 1_000_000) : -1;
          return sb - sa;
        }
        default:
          return (
            a.offer.wholesale_currency.localeCompare(b.offer.wholesale_currency)
            || numericCost(a.offer.wholesale_cost) - numericCost(b.offer.wholesale_cost)
          );
      }
    });
  }

  const activeFamilyGroup = $derived(
    brandFamilies.find((f) => f.slug === selectedFamily) ?? brandFamilies[0] ?? null,
  );
  const activeFamilyOffers = $derived(
    activeFamilyGroup ? applyOfferFilters(activeFamilyGroup.offers) : [],
  );
  const familyTotalPages = $derived(Math.max(1, Math.ceil(activeFamilyOffers.length / pageSize)));
  const activeFamilyPaged = $derived(
    activeFamilyOffers.slice((familyPage - 1) * pageSize, familyPage * pageSize),
  );

  // Unmatched offers kept strictly separate until manually reviewed!
  const unmatchedAll = $derived(allOffers.filter((item) => !item.suggested_brand_slug));
  const unmatchedFiltered = $derived(applyOfferFilters(unmatchedAll));
  const unmatchedTotalPages = $derived(Math.max(1, Math.ceil(unmatchedFiltered.length / pageSize)));
  const unmatchedPaged = $derived(
    unmatchedFiltered.slice((unmatchedPage - 1) * pageSize, unmatchedPage * pageSize),
  );

  $effect(() => {
    debouncedSearch;
    supplierFilter;
    currencyFilter;
    onlyAvailable;
    sortBy;
    familyPage = 1;
    unmatchedPage = 1;
  });

  $effect(() => {
    selectedFamily;
    familyPage = 1;
  });

  function togglePin(id: string): void {
    if (pinnedIds.includes(id)) {
      pinnedIds = pinnedIds.filter((x) => x !== id);
    } else if (pinnedIds.length >= 6) {
      dashboard.notify(
        locale === 'ar'
          ? 'يمكن تثبيت حتى 6 عروض في مصفوفة المقارنة في وقت واحد.'
          : 'You can pin up to 6 offers side-by-side at once.',
        'error',
      );
    } else {
      pinnedIds = [...pinnedIds, id];
    }
  }

  function openDetails(item: SupplierOfferAdminDto): void {
    detailOffer = item;
    detailOpen = true;
  }

  function refreshAll(): void {
    void Promise.all([overviewQuery.refetch(), accountsQuery.refetch(), offersQuery.refetch()]);
  }
</script>

<section class="grid min-w-0 w-full gap-5">
  <CommerceSubnav
    activeTab="compare"
    {overview}
    {accessDenied}
    title={tr(m.commerce_compare_title)}
    subtitle={tr(m.commerce_compare_subtitle)}
    breadcrumbs={[
      { label: tr(m.dashboard_commerce_console), href: '/' },
      { label: tr(m.dashboard_commerce_compare) },
    ]}
    onRefresh={refreshAll}
    refreshing={offersQuery.isFetching}
  />

  {#if (overviewQuery.isError || accountsQuery.isError) && !accessDenied}
    <Card class="min-w-0 border-destructive/40 bg-destructive/5">
      <CardContent class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
        <div class="flex items-center gap-2 text-destructive">
          <AlertTriangle size={14} class="shrink-0" />
          <span>
            {locale === 'ar'
              ? 'تعذّر تحديث ملخص الحسابات أو نظرة التجارة العامة.'
              : 'Failed to load full commerce summary or supplier account metadata.'}
          </span>
        </div>
        <Button size="xs" variant="outline" onclick={refreshAll}>
          {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
        </Button>
      </CardContent>
    </Card>
  {/if}

  <!-- Commercial Guardrail Notice -->
  <div class="dash-glass-panel flex flex-wrap items-start gap-3 rounded-2xl px-4 py-3 text-xs">
    <ShieldAlert size={16} class="mt-0.5 shrink-0 text-[var(--store-signal)]" />
    <div class="min-w-0 flex-1 leading-relaxed text-muted-foreground">
      <strong class="text-foreground">
        {locale === 'ar' ? 'قاعدة الدقة التجارية:' : 'Commercial Precision Guardrail:'}
      </strong>
      {locale === 'ar'
        ? ' لا يدمج مالفيرس عرضين تلقائياً لمجرد تشابه الاسم. ثبّت العروض للمقارنة جنباً إلى جنب وتحقق من المدة وطريقة التفعيل والتسليم والضمان والعملة وحساب المصدر. العروض غير المطابقة تبقى معزولة في تبويب مستقل حتى مراجعتها يدوياً.'
        : ' Mulverse never auto-merges two supplier offers based on name similarity alone. Pin specific offers side-by-side to inspect exact duration, activation method, delivery mode, warranty, currency, and account source. Unmatched offers stay strictly separated for manual review.'}
    </div>
  </div>

  <!-- Side-by-Side Comparison Matrix -->
  <Card class="min-w-0">
    <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-[var(--dash-hairline)] px-5 py-3.5">
      <div class="flex items-center gap-2">
        <GitCompareArrows size={16} />
        <CardTitle class="text-sm font-semibold">
          {locale === 'ar'
            ? `مصفوفة المقارنة المباشرة (${formatNumber(pinnedOffers.length, locale)} / 6)`
            : `Side-by-Side Comparison Matrix (${formatNumber(pinnedOffers.length, locale)} / 6)`}
        </CardTitle>
      </div>
      {#if pinnedOffers.length > 0}
        <Button
          size="xs"
          variant="ghost"
          onclick={() => {
            pinnedIds = [];
          }}
        >
          <X size={12} />
          <span>{locale === 'ar' ? 'تفريغ المقارنة' : 'Clear Matrix'}</span>
        </Button>
      {/if}
    </CardHeader>

    <CardContent class="p-0">
      {#if pinnedOffers.length === 0}
        <div class="flex flex-col items-center gap-2 px-5 py-9 text-center text-xs text-muted-foreground">
          <Pin size={20} class="text-muted-foreground/60" />
          <p class="m-0 max-w-md font-medium text-foreground">
            {locale === 'ar'
              ? 'ثبّت عرضين أو أكثر من القوائم أدناه لمقارنتها جنباً إلى جنب بكامل مواصفاتها التجارية.'
              : 'Pin two or more offers from the lists below to compare their exact commercial specifications side-by-side.'}
          </p>
        </div>
      {:else}
        {#if compatibilityReport}
          <div class="border-b border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] px-5 py-3 text-xs">
            {#if compatibilityReport.warnings.length === 0}
              <div class="flex items-center gap-2 text-[var(--store-verified)]">
                <CheckCircle2 size={14} class="shrink-0" />
                <span class="font-medium">
                  {locale === 'ar'
                    ? 'العروض المثبتة متوافقة في التصنيف والمدة والتفعيل والضمان والعملة — مقارنة مباشرة صالحة.'
                    : 'Pinned offers match on classification, duration, activation, warranty, and currency — direct commercial comparison is valid.'}
                </span>
              </div>
            {:else}
              <div class="grid gap-1.5">
                <div class="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-300">
                  <AlertTriangle size={14} />
                  <span>
                    {locale === 'ar'
                      ? 'فروق تجارية مكتشفة بين العروض المثبتة:'
                      : 'Commercial attribute differences detected across pinned offers:'}
                  </span>
                </div>
                <ul class="m-0 list-disc space-y-1 ps-5 text-[11.5px] text-muted-foreground">
                  {#each compatibilityReport.warnings as w, idx (idx)}
                    <li>{w[locale]}</li>
                  {/each}
                </ul>
              </div>
            {/if}
          </div>
        {/if}

        <div class="overflow-x-auto">
          <table class="w-full text-start text-xs">
            <thead class="border-b border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)]">
              <tr>
                <th class="w-40 px-4 py-3 text-start text-[11px] font-semibold text-muted-foreground">
                  {locale === 'ar' ? 'المعيار التجاري' : 'Attribute'}
                </th>
                {#each pinnedOffers as item (item.offer.id)}
                  {@const identity = getSupplierIdentity(item.supplier_kind)}
                  <th class="min-w-[220px] px-4 py-3 text-start align-top">
                    <div class="flex items-start justify-between gap-2">
                      <div class="flex min-w-0 items-center gap-2">
                        <SupplierMark kind={item.supplier_kind} size="sm" />
                        <div class="grid min-w-0 gap-0.5">
                          <span class="truncate font-semibold text-foreground">{identity.name}</span>
                          <span class="truncate text-[10.5px] font-normal text-muted-foreground">
                            {item.supplier_account_label}
                          </span>
                        </div>
                      </div>
                      <Button
                        size="icon-xs"
                        variant="ghost"
                        aria-label={locale === 'ar' ? 'إزالة من المقارنة' : 'Remove from comparison'}
                        onclick={() => togglePin(item.offer.id)}
                      >
                        <X size={12} />
                      </Button>
                    </div>
                  </th>
                {/each}
              </tr>
            </thead>

            <tbody class="divide-y divide-[var(--dash-hairline)]">
              <tr>
                <td class="px-4 py-2.5 font-medium text-muted-foreground">{locale === 'ar' ? 'عرض المورّد' : 'Supplier Offer'}</td>
                {#each pinnedOffers as item (item.offer.id)}
                  <td class="px-4 py-2.5">
                    <button
                      type="button"
                      class="text-start font-medium text-foreground hover:underline"
                      dir="auto"
                      onclick={() => openDetails(item)}
                    >
                      {item.offer.name}
                    </button>
                    <div class="font-mono text-[10px] text-muted-foreground" dir="ltr">#{item.offer.external_product_id}</div>
                  </td>
                {/each}
              </tr>

              <tr>
                <td class="px-4 py-2.5 font-medium text-muted-foreground">{locale === 'ar' ? 'السعر الأصلي والعملة' : 'Original Price & Currency'}</td>
                {#each pinnedOffers as item (item.offer.id)}
                  {@const isLowest = compatibilityReport?.bestOfferIds.has(item.offer.id) ?? false}
                  <td class="px-4 py-2.5">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <strong class="dash-nums font-mono text-sm text-foreground" dir="ltr">
                        {formatPriceAmount(item.offer.wholesale_cost, item.offer.wholesale_currency, locale)}
                      </strong>
                      {#if isLowest}
                        <Badge variant="success" class="text-[10px]">
                          {locale === 'ar' ? 'أقل سعر بالعملة' : 'Lowest in currency'}
                        </Badge>
                      {/if}
                    </div>
                    {#if item.offer.reference_retail_price}
                      <div class="dash-nums text-[10.5px] text-muted-foreground" dir="ltr">
                        {locale === 'ar' ? 'مرجعي:' : 'Ref:'} {formatPriceAmount(item.offer.reference_retail_price, item.offer.wholesale_currency, locale)}
                      </div>
                    {/if}
                  </td>
                {/each}
              </tr>

              <tr>
                <td class="px-4 py-2.5 font-medium text-muted-foreground">{locale === 'ar' ? 'التوفر والمخزون' : 'Availability & Stock'}</td>
                {#each pinnedOffers as item (item.offer.id)}
                  {@const stockMeta = formatStockSummary(item.offer, locale)}
                  <td class="px-4 py-2.5">
                    <Badge variant={stockMeta.variant} class="text-[10.5px]">{stockMeta.label}</Badge>
                  </td>
                {/each}
              </tr>

              <tr>
                <td class="px-4 py-2.5 font-medium text-muted-foreground">
                  {locale === 'ar' ? 'المدة' : 'Duration'}
                  {#if compatibilityReport && !compatibilityReport.sameDuration}
                    <Badge variant="warning" class="ms-1 text-[9.5px]">{locale === 'ar' ? 'مختلف' : 'Diff'}</Badge>
                  {/if}
                </td>
                {#each pinnedOffers as item (item.offer.id)}
                  <td class="px-4 py-2.5 font-medium text-foreground">
                    {formatDurationText(item.offer.duration_value, item.offer.duration_unit, locale)}
                  </td>
                {/each}
              </tr>

              <tr>
                <td class="px-4 py-2.5 font-medium text-muted-foreground">
                  {locale === 'ar' ? 'طريقة التفعيل' : 'Activation Type'}
                  {#if compatibilityReport && !compatibilityReport.sameActivation}
                    <Badge variant="warning" class="ms-1 text-[9.5px]">{locale === 'ar' ? 'مختلف' : 'Diff'}</Badge>
                  {/if}
                </td>
                {#each pinnedOffers as item (item.offer.id)}
                  <td class="px-4 py-2.5 text-foreground">
                    {activationLabel(item.offer.activation_mode, locale)}
                  </td>
                {/each}
              </tr>

              <tr>
                <td class="px-4 py-2.5 font-medium text-muted-foreground">{locale === 'ar' ? 'طريقة التسليم' : 'Delivery Method'}</td>
                {#each pinnedOffers as item (item.offer.id)}
                  <td class="px-4 py-2.5 text-foreground">
                    {deliveryModeLabel(item.offer.delivery_mode, locale)}
                  </td>
                {/each}
              </tr>

              <tr>
                <td class="px-4 py-2.5 font-medium text-muted-foreground">{locale === 'ar' ? 'الضمان' : 'Warranty'}</td>
                {#each pinnedOffers as item (item.offer.id)}
                  <td class="px-4 py-2.5 text-foreground" dir="auto">
                    {formatWarrantyBadge(item.offer, locale)}
                  </td>
                {/each}
              </tr>

              <tr>
                <td class="px-4 py-2.5 font-medium text-muted-foreground">
                  {locale === 'ar' ? 'التصنيف التجاري' : 'Classification'}
                  {#if compatibilityReport && !compatibilityReport.sameClassification}
                    <Badge variant="failure" class="ms-1 text-[9.5px]">{locale === 'ar' ? 'تعارض' : 'Mismatch'}</Badge>
                  {/if}
                </td>
                {#each pinnedOffers as item (item.offer.id)}
                  <td class="px-4 py-2.5">
                    <Badge variant={classificationBadgeVariant(item.offer.product_classification)} class="text-[10px]">
                      {classificationLabel(item.offer.product_classification, locale)}
                    </Badge>
                  </td>
                {/each}
              </tr>

              <tr>
                <td class="px-4 py-2.5 font-medium text-muted-foreground">{locale === 'ar' ? 'حساب المصدر والتحديث' : 'Account Source & Sync'}</td>
                {#each pinnedOffers as item (item.offer.id)}
                  <td class="px-4 py-2.5 text-[11px] text-muted-foreground">
                    <div class="font-medium text-foreground">{item.supplier_account_label}</div>
                    <div class="dash-nums">{formatShortDate(item.offer.last_seen_at, locale)}</div>
                  </td>
                {/each}
              </tr>

              <tr>
                <td class="px-4 py-2.5 font-medium text-muted-foreground">{locale === 'ar' ? 'إجراءات' : 'Actions'}</td>
                {#each pinnedOffers as item (item.offer.id)}
                  <td class="px-4 py-2.5">
                    <div class="flex flex-wrap gap-1.5">
                      <Button size="xs" variant="outline" onclick={() => openDetails(item)}>
                        <Eye size={11.5} />
                        <span>{locale === 'ar' ? 'تفاصيل' : 'Details'}</span>
                      </Button>
                      <Button
                        size="xs"
                        variant="default"
                        onclick={() => void goto(`/catalog?curate=${encodeURIComponent(item.offer.id)}`)}
                      >
                        <Layers size={11.5} />
                        <span>{locale === 'ar' ? 'اعتماد بمنتج' : 'Curate'}</span>
                      </Button>
                    </div>
                  </td>
                {/each}
              </tr>
            </tbody>
          </table>
        </div>
      {/if}
    </CardContent>
  </Card>

  <!-- Shared Filter Bar for Discovery -->
  <div class="dash-glass-panel grid min-w-0 grid-cols-1 gap-2 rounded-2xl p-3 sm:grid-cols-2 lg:grid-cols-5">
    <div class="relative min-w-0 lg:col-span-2">
      <Search size={13} class="pointer-events-none absolute inset-y-0 start-3 my-auto text-muted-foreground" />
      <Input
        class="h-8 rounded-xl ps-8 text-xs"
        aria-label={locale === 'ar' ? 'البحث في العروض' : 'Search offers'}
        placeholder={locale === 'ar' ? 'ابحث باسم العرض، المعرّف، الوصف، أو الحساب...' : 'Search offers by name, ID, description, or account...'}
        bind:value={searchText}
      />
    </div>

    <select
      aria-label={locale === 'ar' ? 'المورّد' : 'Supplier'}
      class="h-8 min-w-0 rounded-xl border border-input bg-background px-2.5 text-xs text-foreground"
      bind:value={supplierFilter}
    >
      <option value="">{locale === 'ar' ? 'كل الموردين' : 'All Suppliers'}</option>
      {#each activeSuppliersInData as k (k)}
        <option value={k}>{getSupplierIdentity(k).name}</option>
      {/each}
    </select>

    <select
      aria-label={locale === 'ar' ? 'العملة' : 'Currency'}
      class="h-8 min-w-0 rounded-xl border border-input bg-background px-2.5 text-xs text-foreground"
      bind:value={currencyFilter}
    >
      <option value="">{locale === 'ar' ? 'كل العملات' : 'All Currencies'}</option>
      {#each activeCurrenciesInData as cur (cur)}
        <option value={cur}>{cur}</option>
      {/each}
    </select>

    <div class="flex min-w-0 flex-wrap items-center gap-2 sm:flex-nowrap">
      <select
        aria-label={locale === 'ar' ? 'الترتيب' : 'Sort'}
        class="h-8 min-w-0 flex-1 rounded-xl border border-input bg-background px-2.5 text-xs text-foreground"
        bind:value={sortBy}
      >
        <option value="price_asc">{locale === 'ar' ? 'الأرخص (حسب العملة)' : 'Lowest Price (by currency)'}</option>
        <option value="price_desc">{locale === 'ar' ? 'الأعلى سعراً' : 'Highest Price'}</option>
        <option value="supplier">{locale === 'ar' ? 'حسب المورّد' : 'By Supplier'}</option>
        <option value="stock_desc">{locale === 'ar' ? 'الأعلى مخزوناً' : 'Highest Stock'}</option>
      </select>
      <Button
        size="xs"
        variant={onlyAvailable ? 'default' : 'outline'}
        class="h-8 shrink-0 rounded-xl"
        onclick={() => {
          onlyAvailable = !onlyAvailable;
        }}
      >
        {locale === 'ar' ? 'المتوفر فقط' : 'In Stock'}
      </Button>
    </div>
  </div>

  <!-- Discovery Tabs: Recognized Product Families vs Unmatched Manual Review -->
  <Tabs bind:value={activeTab} class="grid min-w-0 gap-4">
    <TabsList class="flex h-auto w-fit max-w-full flex-wrap">
      <TabsTrigger value="families">
        {tr(m.commerce_recognized_families)} ({formatNumber(brandFamilies.length, locale)})
      </TabsTrigger>
      <TabsTrigger value="unmatched">
        {tr(m.commerce_unmatched_review)} ({formatNumber(unmatchedAll.length, locale)})
      </TabsTrigger>
    </TabsList>

    <!-- TAB 1: BY RECOGNIZED PRODUCT FAMILY -->
    <TabsContent value="families" class="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-12">
      <!-- Brand Family Rail -->
      <Card class="min-w-0 lg:col-span-4 xl:col-span-3">
        <CardHeader class="grid gap-2 border-b border-[var(--dash-hairline)] p-3.5">
          <div class="relative">
            <Search size={12.5} class="pointer-events-none absolute inset-y-0 start-2.5 my-auto text-muted-foreground" />
            <Input
              class="h-8 rounded-lg ps-8 text-xs"
              aria-label={locale === 'ar' ? 'تصفية المنتجات المعرّفة' : 'Filter product families'}
              placeholder={locale === 'ar' ? 'تصفية المنتجات المعرّفة...' : 'Filter product families...'}
              bind:value={familySearch}
            />
          </div>
        </CardHeader>
        <CardContent class="max-h-[560px] divide-y divide-[var(--dash-hairline)] overflow-y-auto p-0">
          {#if offersQuery.isLoading}
            <p class="m-0 px-4 py-6 text-center text-xs text-muted-foreground">
              {locale === 'ar' ? 'جارٍ تجميع المنتجات...' : 'Grouping families...'}
            </p>
          {:else if visibleFamilies.length === 0}
            <p class="m-0 px-4 py-6 text-center text-xs text-muted-foreground">
              {locale === 'ar' ? 'لا توجد عائلات منتجات مطابقة.' : 'No matching product families.'}
            </p>
          {:else}
            {#each visibleFamilies as fam (fam.slug)}
              {@const active = activeFamilyGroup?.slug === fam.slug}
              <button
                type="button"
                onclick={() => {
                  selectedFamily = fam.slug;
                }}
                class={`flex w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-start text-xs transition-colors ${
                  active ? 'bg-foreground text-background' : 'hover:bg-foreground/[0.04]'
                }`}
              >
                <div class="flex min-w-0 items-center gap-2.5">
                  <BrandMark slug={fam.slug} label={fam.slug} size="sm" {darkTheme} />
                  <div class="grid min-w-0">
                    <span class="truncate font-semibold">{fam.slug}</span>
                    <span class={`text-[10.5px] ${active ? 'text-background/75' : 'text-muted-foreground'}`}>
                      {formatNumber(fam.supplierKinds.length, locale)} {locale === 'ar' ? 'موردين' : 'suppliers'} ·
                      {formatNumber(fam.availableCount, locale)} {locale === 'ar' ? 'متاح' : 'avail'}
                    </span>
                  </div>
                </div>
                <span
                  class={`dash-nums shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10.5px] ${
                    active ? 'bg-background/15 text-background' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {formatNumber(fam.offers.length, locale)}
                </span>
              </button>
            {/each}
          {/if}
        </CardContent>
      </Card>

      <!-- Offers Inside Selected Product Family (never merged!) -->
      <Card class="min-w-0 lg:col-span-8 xl:col-span-9">
        <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-[var(--dash-hairline)] px-5 py-3.5">
          {#if activeFamilyGroup}
            <div class="flex min-w-0 items-center gap-2.5">
              <BrandMark slug={activeFamilyGroup.slug} label={activeFamilyGroup.slug} size="sm" {darkTheme} />
              <div class="grid min-w-0 gap-0.5">
                <CardTitle class="truncate text-sm font-semibold">
                  {activeFamilyGroup.slug}
                </CardTitle>
                <span class="dash-nums text-[11px] text-muted-foreground">
                  {formatNumber(activeFamilyOffers.length, locale)} {locale === 'ar' ? 'عرض عبر' : 'offers across'}
                  {formatNumber(activeFamilyGroup.supplierKinds.length, locale)} {locale === 'ar' ? 'موردين' : 'suppliers'}
                  · {activeFamilyGroup.currencies.join(', ')}
                </span>
              </div>
            </div>
          {/if}
        </CardHeader>
        <CardContent class="p-0">
          {@render offersCompareTable(activeFamilyPaged)}
          {@render tablePagination(familyPage, familyTotalPages, activeFamilyOffers.length, (next) => {
            familyPage = next;
          })}
        </CardContent>
      </Card>
    </TabsContent>

    <!-- TAB 2: UNMATCHED OFFERS — KEPT SEPARATE FOR MANUAL REVIEW -->
    <TabsContent value="unmatched" class="min-w-0">
      <Card class="min-w-0">
        <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-[var(--dash-hairline)] px-5 py-3.5">
          <div class="grid min-w-0 gap-0.5">
            <CardTitle class="text-sm font-semibold">{tr(m.commerce_unmatched_review)}</CardTitle>
            <span class="dash-nums text-[11.5px] text-muted-foreground">
              {locale === 'ar'
                ? `${formatNumber(unmatchedFiltered.length, locale)} عرض غير مرتبط بعلامة معرّفة — معزولة حتى يتم فحصها وتثبيتها يدوياً للمقارنة.`
                : `${formatNumber(unmatchedFiltered.length, locale)} offers without a recognized brand match — kept separate until manually reviewed and pinned.`}
            </span>
          </div>
        </CardHeader>
        <CardContent class="p-0">
          {@render offersCompareTable(unmatchedPaged)}
          {@render tablePagination(unmatchedPage, unmatchedTotalPages, unmatchedFiltered.length, (next) => {
            unmatchedPage = next;
          })}
        </CardContent>
      </Card>
    </TabsContent>
  </Tabs>
</section>

<OfferDetailSheet
  bind:open={detailOpen}
  item={detailOffer}
  account={detailOffer ? (accountById.get(detailOffer.offer.supplier_account_id) ?? null) : null}
  {locale}
  {darkTheme}
  onCompare={(item) => {
    if (!pinnedIds.includes(item.offer.id)) togglePin(item.offer.id);
  }}
/>

{#snippet tablePagination(currentPage: number, totalPages: number, totalRows: number, onChange: (next: number) => void)}
  {#if totalPages > 1}
    <div class="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--dash-hairline)] px-4 py-3 text-xs text-muted-foreground sm:px-5">
      <span class="dash-nums">
        {locale === 'ar'
          ? `الصفحة ${formatNumber(currentPage, locale)} من ${formatNumber(totalPages, locale)} (${formatNumber(totalRows, locale)} عرض)`
          : `Page ${formatNumber(currentPage, locale)} of ${formatNumber(totalPages, locale)} (${formatNumber(totalRows, locale)} offers)`}
      </span>
      <div class="flex items-center gap-1.5">
        <Button
          size="xs"
          variant="outline"
          disabled={currentPage <= 1}
          aria-label={locale === 'ar' ? 'الصفحة السابقة' : 'Previous page'}
          onclick={() => onChange(Math.max(1, currentPage - 1))}
        >
          <ChevronLeft size={13} class="rtl:rotate-180" />
          <span>{locale === 'ar' ? 'السابق' : 'Prev'}</span>
        </Button>
        <Button
          size="xs"
          variant="outline"
          disabled={currentPage >= totalPages}
          aria-label={locale === 'ar' ? 'الصفحة التالية' : 'Next page'}
          onclick={() => onChange(Math.min(totalPages, currentPage + 1))}
        >
          <span>{locale === 'ar' ? 'التالي' : 'Next'}</span>
          <ChevronRight size={13} class="rtl:rotate-180" />
        </Button>
      </div>
    </div>
  {/if}
{/snippet}

{#snippet offersCompareTable(rows: SupplierOfferAdminDto[])}
  {#if offersQuery.isLoading}
    <MulverseLoader
      variant="section"
      size="sm"
      label={locale === 'ar' ? 'جارٍ تجهيز مصفوفة المقارنة...' : 'Loading supplier offers for comparison...'}
    />
  {:else if offersQuery.isError && !accessDenied}
    <div class="flex flex-col items-center gap-2.5 px-5 py-10 text-center text-xs">
      <AlertTriangle size={18} class="text-destructive" />
      <p class="m-0 text-muted-foreground">
        {locale === 'ar' ? 'تعذّر تحميل عروض الموردين للمقارنة.' : 'Failed to load supplier offers for comparison.'}
      </p>
      <Button size="xs" variant="outline" onclick={refreshAll}>
        {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
      </Button>
    </div>
  {:else if rows.length === 0}
    <p class="m-0 px-5 py-10 text-center text-xs text-muted-foreground">
      {locale === 'ar' ? 'لا توجد عروض مطابقة للفلاتر الحالية.' : 'No offers match the current filters.'}
    </p>
  {:else}
    <div class="overflow-x-auto">
      <table class="w-full text-start text-xs">
        <thead class="border-b border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] text-[11px] text-muted-foreground">
          <tr>
            <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'المورّد والحساب' : 'Supplier & Account'}</th>
            <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'عرض المورّد' : 'Supplier Offer'}</th>
            <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'السعر الأصلي' : 'Price'}</th>
            <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'المدة والتفعيل' : 'Duration & Mode'}</th>
            <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'الضمان' : 'Warranty'}</th>
            <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'المخزون' : 'Stock'}</th>
            <th class="px-4 py-2.5 text-end font-medium">{locale === 'ar' ? 'مقارنة' : 'Compare'}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[var(--dash-hairline)]">
          {#each rows as item (item.offer.id)}
            {@const pinned = pinnedIds.includes(item.offer.id)}
            {@const stockMeta = formatStockSummary(item.offer, locale)}
            {@const supInfo = getSupplierIdentity(item.supplier_kind)}
            <tr class={`transition-colors hover:bg-foreground/[0.025] ${pinned ? 'bg-foreground/[0.04]' : ''}`}>
              <td class="whitespace-nowrap px-4 py-2.5">
                <div class="flex items-center gap-2">
                  <SupplierMark kind={item.supplier_kind} size="xs" />
                  <div class="grid">
                    <span class="font-medium text-foreground">{supInfo.name}</span>
                    <span class="text-[10.5px] text-muted-foreground">{item.supplier_account_label}</span>
                  </div>
                </div>
              </td>
              <td class="max-w-[260px] px-4 py-2.5">
                <button
                  type="button"
                  class="line-clamp-1 text-start font-medium text-foreground hover:underline"
                  dir="auto"
                  onclick={() => openDetails(item)}
                >
                  {item.offer.name}
                </button>
                <div class="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <span class="font-mono" dir="ltr">#{item.offer.external_product_id}</span>
                  {#if item.suggested_brand_slug}
                    <span class="inline-flex items-center gap-0.5"><Sparkles size={9} />{item.suggested_brand_slug}</span>
                  {/if}
                </div>
              </td>
              <td class="dash-nums whitespace-nowrap px-4 py-2.5 font-mono font-semibold text-foreground" dir="ltr">
                {formatPriceAmount(item.offer.wholesale_cost, item.offer.wholesale_currency, locale)}
              </td>
              <td class="whitespace-nowrap px-4 py-2.5">
                <div class="font-medium text-foreground">
                  {formatDurationText(item.offer.duration_value, item.offer.duration_unit, locale)}
                </div>
                <div class="text-[10.5px] text-muted-foreground">
                  {activationLabel(item.offer.activation_mode, locale)} · {deliveryModeLabel(item.offer.delivery_mode, locale)}
                </div>
              </td>
              <td class="max-w-[150px] px-4 py-2.5 text-[11px] text-foreground/90" dir="auto">
                <span class="line-clamp-2">{formatWarrantyBadge(item.offer, locale)}</span>
              </td>
              <td class="whitespace-nowrap px-4 py-2.5">
                <Badge variant={stockMeta.variant} class="text-[10px]">{stockMeta.label}</Badge>
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-end">
                <div class="flex items-center justify-end gap-1">
                  <Button size="xs" variant={pinned ? 'default' : 'outline'} onclick={() => togglePin(item.offer.id)}>
                    {#if pinned}
                      <PinOff size={11.5} />
                      <span>{tr(m.commerce_unpin_compare)}</span>
                    {:else}
                      <Pin size={11.5} />
                      <span>{tr(m.commerce_pin_compare)}</span>
                    {/if}
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    aria-label={locale === 'ar' ? 'التفاصيل' : 'Details'}
                    onclick={() => openDetails(item)}
                  >
                    <Eye size={12} />
                  </Button>
                </div>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
{/snippet}
