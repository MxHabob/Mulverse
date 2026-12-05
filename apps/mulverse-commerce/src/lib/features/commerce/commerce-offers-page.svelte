<script lang="ts">
  import { getContext, onMount } from 'svelte';
  import {
    Check,
    ChevronDown,
    ChevronUp,
    Code2,
    Eye,
    EyeOff,
    Layers,
    PackageCheck,
    Percent,
    RefreshCw,
    Search,
    ShieldCheck,
    Sparkles,
    Store,
    Tag,
  } from '@lucide/svelte';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import type { LaunchCampaignConfig } from '#lib/server/local-commerce/types.js';
  import type { OffersHubDealItem, ProductComparisonRow } from '#lib/server/local-commerce/store.js';
  import BrandMark from './brand-mark.svelte';
  import CommerceSubnav from './commerce-subnav.svelte';
  import SupplierMark from './supplier-mark.svelte';

  type OffersHubData = {
    usdToYer: number;
    campaign: LaunchCampaignConfig;
    stats: {
      totalOffers: number;
      availableOffers: number;
      supplierDiscountCount: number;
      bulkDiscountCount: number;
      comboCount: number;
      unmatchedCount: number;
      approvedCount: number;
      approvedProductsCount: number;
      apiProductCount: number;
      totalProducts: number;
      publishedVersion: number | null;
    };
    supplierDeals: OffersHubDealItem[];
    bulkDeals: OffersHubDealItem[];
    comboDeals: OffersHubDealItem[];
    unmatchedOffers: OffersHubDealItem[];
    comparisons: ProductComparisonRow[];
  };

  type ActiveSection = 'compare' | 'campaign' | 'supplier-deals' | 'bulk-deals' | 'combos' | 'new-products';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const locale = $derived(dashboard.state.locale.current);
  const darkTheme = $derived(dashboard.state.darkTheme);
  const isAr = $derived(locale === 'ar');

  let loading = $state(true);
  let savingCampaign = $state(false);
  let exporting = $state(false);
  let curating = $state(false);
  let busyOfferId = $state<string | null>(null);
  let data = $state<OffersHubData | null>(null);
  let errorMsg = $state<string | null>(null);

  let activeSection = $state<ActiveSection>('compare');
  let searchQuery = $state('');
  let categoryFilter = $state('all');
  let typeFilter = $state<'all' | 'subscriptions' | 'api'>('all');
  let availableOnly = $state(true);
  let expandedSlug = $state<string | null>('chatgpt');
  let showRawForOffer = $state<string | null>(null);

  // Editable tiered campaign & FX controls (<= $8: 35%, > $8: 25%, launch: 10%)
  let fxUsdYer = $state(550);
  let campaignEnabled = $state(true);
  let smallThresholdUsd = $state(8);
  let smallOfficialPct = $state(35);
  let largeOfficialPct = $state(25);
  let launchPct = $state(10);
  let extraFeePct = $state(0);
  let extraFeeFixedYer = $state(0);
  let minProfitYer = $state(150);

  async function loadHub(): Promise<void> {
    loading = true;
    errorMsg = null;
    try {
      const res = await fetch('/local-api/offers-hub');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = (await res.json()) as OffersHubData;
      data = payload;
      fxUsdYer = payload.usdToYer;
      campaignEnabled = payload.campaign.enabled;
      smallThresholdUsd = payload.campaign.smallTicketThresholdUsd ?? 8;
      smallOfficialPct = payload.campaign.smallTicketOfficialMarkupPercent ?? 35;
      largeOfficialPct = payload.campaign.largeTicketOfficialMarkupPercent ?? payload.campaign.officialMarkupPercent ?? 25;
      launchPct = payload.campaign.launchMarkupPercent;
      extraFeePct = payload.campaign.defaultExtraFeePercent;
      extraFeeFixedYer = payload.campaign.defaultExtraFeeFixedYer;
      minProfitYer = payload.campaign.minNetProfitYer;
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : 'Failed to load offers hub';
    } finally {
      loading = false;
    }
  }

  async function saveCampaignSettings(): Promise<void> {
    const ok = window.confirm(
      isAr
        ? `تأكيد تحديث التسعير العام (سعر الصرف ${fxUsdYer} ر.ي · هامش ${smallOfficialPct}%/${largeOfficialPct}% · افتتاح ${launchPct}%) وتحديث ملف المتجر؟`
        : `Confirm updating global pricing (${fxUsdYer} YER · ${smallOfficialPct}%/${largeOfficialPct}% · launch ${launchPct}%) and syncing Store snapshot?`,
    );
    if (!ok) return;
    savingCampaign = true;
    try {
      const res = await fetch('/local-api/launch-campaign', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled: campaignEnabled,
          usdToYer: Number(fxUsdYer) || 550,
          smallTicketThresholdUsd: Number(smallThresholdUsd) || 8,
          smallTicketOfficialMarkupPercent: Number(smallOfficialPct),
          largeTicketOfficialMarkupPercent: Number(largeOfficialPct),
          officialMarkupPercent: Number(largeOfficialPct),
          launchMarkupPercent: Number(launchPct),
          defaultExtraFeePercent: Number(extraFeePct) || 0,
          defaultExtraFeeFixedYer: Number(extraFeeFixedYer) || 0,
          minNetProfitYer: Number(minProfitYer) || 0,
        }),
      });
      if (!res.ok) throw new Error('Failed to save pricing & launch settings');
      await loadHub();
      dashboard.notify(
        isAr
          ? 'تم حفظ سعر الصرف والتسعير المتدرج (35% / 25% / 10%) وتحديث ملف المتجر تلقائيًا.'
          : 'Saved FX rate, tiered margins (35% / 25% / 10%), and refreshed Store snapshot.',
      );
    } catch (err) {
      dashboard.notify(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      savingCampaign = false;
    }
  }

  async function autoCurateAndExport(): Promise<void> {
    const totalCatalogCount = data?.stats.totalProducts ?? 150;
    const ok = window.confirm(
      isAr
        ? `هل تريد إعادة ترتيب واعتماد أفضل الباقات تلقائيًا لكل الـ ${totalCatalogCount} منتج وتصديرها للمتجر الآن؟`
        : `Auto-curate the best non-duplicate packages across all ${totalCatalogCount} products and export to the Store now?`,
    );
    if (!ok) return;
    curating = true;
    try {
      const res = await fetch('/local-api/auto-curate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetExisting: false, maxPerProduct: 14 }),
      });
      const body = (await res.json()) as {
        error?: string;
        productsCovered?: number;
        packagesApproved?: number;
        dealsIncluded?: number;
        exportedVersion?: number | null;
      };
      if (!res.ok) throw new Error(body.error || 'Auto-curation failed');
      await loadHub();
      dashboard.notify(
        isAr
          ? `تم الترتيب والاعتماد التلقائي (${body.productsCovered} منتج · ${body.packagesApproved} باقة · ${body.dealsIncluded} عرض) وتصدير v${body.exportedVersion}.`
          : `Auto-curated ${body.productsCovered} products (${body.packagesApproved} packages · ${body.dealsIncluded} deals) & exported v${body.exportedVersion}.`,
      );
    } catch (err) {
      dashboard.notify(err instanceof Error ? err.message : 'Auto-curation failed', 'error');
    } finally {
      curating = false;
    }
  }

  async function toggleApproval(item: OffersHubDealItem, productSlug?: string): Promise<void> {
    busyOfferId = item.offerId;
    try {
      const res = await fetch('/local-api/approvals/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offerId: item.offerId,
          productSlug: productSlug ?? item.sanitized.matchedProductSlug,
          approved: !item.isApproved,
        }),
      });
      const body = (await res.json()) as { error?: string; approved?: boolean };
      if (!res.ok) throw new Error(body.error || 'Approval update failed');
      await loadHub();
      dashboard.notify(
        body.approved
          ? isAr
            ? 'تمت إضافة العرض لقائمة الاعتماد للمتجر.'
            : 'Offer approved for storefront export.'
          : isAr
            ? 'تمت إزالة العرض من قائمة الاعتماد.'
            : 'Offer removed from storefront approvals.',
      );
    } catch (err) {
      dashboard.notify(err instanceof Error ? err.message : 'Action failed', 'error');
    } finally {
      busyOfferId = null;
    }
  }

  async function exportApprovedToStore(): Promise<void> {
    const ok = window.confirm(
      isAr
        ? `تأكيد تصدير الاختيارات الحالية (${data?.stats.approvedCount ?? 0} باقة) لتحديث المتجر المحلي؟`
        : `Confirm exporting current approvals (${data?.stats.approvedCount ?? 0} packages) to update the local Storefront?`,
    );
    if (!ok) return;
    exporting = true;
    try {
      const res = await fetch('/local-api/export-storefront', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: isAr
            ? `اعتماد محلي (${fxUsdYer} ر.ي · ${campaignEnabled ? `${launchPct}% افتتاح` : `${smallOfficialPct}%/${largeOfficialPct}% رسمي`})`
            : `Local approval (${fxUsdYer} YER · ${campaignEnabled ? `${launchPct}% launch` : `${smallOfficialPct}%/${largeOfficialPct}% official`})`,
        }),
      });
      const body = (await res.json()) as {
        error?: string;
        version?: number;
        productsCount?: number;
        packagesCount?: number;
      };
      if (!res.ok) throw new Error(body.error || 'Export failed');
      await loadHub();
      dashboard.notify(
        isAr
          ? `تم تصدير النسخة v${body.version} إلى المتجر (${body.productsCount} منتج · ${body.packagesCount} باقة نظيفة).`
          : `Exported v${body.version} to Store (${body.productsCount} products · ${body.packagesCount} clean packages).`,
      );
    } catch (err) {
      dashboard.notify(err instanceof Error ? err.message : 'Export failed', 'error');
    } finally {
      exporting = false;
    }
  }

  function fmtYer(n: number): string {
    return `${Math.round(n).toLocaleString('en-US')} ${isAr ? 'ر.ي' : 'YER'}`;
  }

  function fmtUsd(n: number): string {
    return `$${n.toFixed(2)}`;
  }

  const categories = [
    { id: 'all', ar: 'الكل', en: 'All' },
    { id: 'api', ar: 'مفاتيح API', en: 'API Keys' },
    { id: 'ai', ar: 'الذكاء الاصطناعي', en: 'AI' },
    { id: 'productivity', ar: 'الإنتاجية', en: 'Productivity' },
    { id: 'design', ar: 'التصميم', en: 'Design' },
    { id: 'learning', ar: 'التعلّم', en: 'Learning' },
    { id: 'entertainment', ar: 'الترفيه', en: 'Entertainment' },
    { id: 'gaming', ar: 'الألعاب', en: 'Gaming' },
    { id: 'music', ar: 'الموسيقى', en: 'Music' },
    { id: 'security', ar: 'الأمان', en: 'Security' },
  ];

  const filteredComparisons = $derived.by(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.comparisons.filter((row) => {
      if (categoryFilter !== 'all' && row.categoryId !== categoryFilter) return false;
      if (typeFilter === 'api' && !row.isApi) return false;
      if (typeFilter === 'subscriptions' && row.isApi) return false;
      if (availableOnly && row.availableCount === 0) return false;
      if (q) {
        const hay = `${row.slug} ${row.nameAr} ${row.nameEn} ${row.categoryId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  // Live tiered simulator previews: $3 (small <= $8 -> 35%) and $15 (large > $8 -> 25%)
  function simulateUsd(usd: number) {
    const fx = Number(fxUsdYer) || 550;
    const costYer = usd * fx;
    const extraYer = costYer * ((Number(extraFeePct) || 0) / 100) + (Number(extraFeeFixedYer) || 0);
    const landed = costYer + extraYer;
    const isSmall = usd <= (Number(smallThresholdUsd) || 8);
    const offPct = isSmall ? Number(smallOfficialPct) || 35 : Number(largeOfficialPct) || 25;
    const official = Math.ceil((landed * (1 + offPct / 100)) / 50) * 50;
    const rawActive = campaignEnabled
      ? Math.max(landed * (1 + (Number(launchPct) || 10) / 100), landed + (Number(minProfitYer) || 0))
      : official;
    const active = Math.ceil(rawActive / 50) * 50;
    const finalOff = campaignEnabled ? Math.max(official, active) : active;
    const profit = Math.round(active - landed);
    const savings = campaignEnabled && finalOff > active ? Math.round(((finalOff - active) / finalOff) * 100) : 0;
    return { usd, isSmall, offPct, costYer: Math.round(costYer), landed: Math.round(landed), official: finalOff, active, profit, savings };
  }

  const smallPreview = $derived(simulateUsd(3));
  const largePreview = $derived(simulateUsd(15));

  onMount(loadHub);
</script>

<div class="mx-auto flex w-full max-w-7xl flex-col gap-6 pb-12">
  <CommerceSubnav
    activeTab="offers"
    onRefresh={loadHub}
    refreshing={loading}
    title={isAr ? 'العروض وحملة الافتتاح ومقارنة الموردين' : 'Offers, Launch Campaign & Supplier Compare'}
    subtitle={isAr
      ? `الوضع المحلي بدون قاعدة بيانات · سعر الصرف ${fxUsdYer} ر.ي · هامش رسمي ${smallOfficialPct}% (≤$${smallThresholdUsd}) و${largeOfficialPct}% (>$${smallThresholdUsd}) وعرض افتتاح ${launchPct}%.`
      : `Zero-DB Local Mode · 1 USD = ${fxUsdYer} YER · Tiered Official (${smallOfficialPct}% <= $${smallThresholdUsd} / ${largeOfficialPct}% > $${smallThresholdUsd}) & ${launchPct}% Launch Promo.`}
    breadcrumbs={[
      { label: isAr ? 'التجارة والموردون' : 'Commerce', href: '/' },
      { label: isAr ? 'العروض والحملات' : 'Offers & Deals' },
    ]}
  />

  {#if errorMsg}
    <Card class="border-destructive/40 bg-destructive/5">
      <CardContent class="flex items-center justify-between py-4 text-sm text-destructive">
        <span>{errorMsg}</span>
        <Button size="sm" variant="outline" onclick={loadHub}>
          <RefreshCw size={14} class="me-1.5" />
          {isAr ? 'إعادة المحاولة' : 'Retry'}
        </Button>
      </CardContent>
    </Card>
  {/if}

  <!-- Top KPI & Export Bar -->
  <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
    <Card class="border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)]">
      <CardContent class="p-4">
        <div class="text-xs text-muted-foreground">{isAr ? 'سعر الصرف المعتمد' : 'Active FX Rate'}</div>
        <div class="mt-1 font-mono text-xl font-bold text-foreground">
          <bdi dir="ltr">1 USD = {fxUsdYer}</bdi> {isAr ? 'ر.ي' : 'YER'}
        </div>
        <div class="mt-1 text-[11px] text-muted-foreground">
          {campaignEnabled
            ? isAr
              ? `حملة الافتتاح مفعّلة (${launchPct}% بدل ${smallOfficialPct}% / ${largeOfficialPct}%)`
              : `Launch active (${launchPct}% vs ${smallOfficialPct}% / ${largeOfficialPct}%)`
            : isAr
              ? `التسعير الرسمي (${smallOfficialPct}% ص / ${largeOfficialPct}% ك)`
              : `Official (${smallOfficialPct}% small / ${largeOfficialPct}% large)`}
        </div>
      </CardContent>
    </Card>

    <Card class="border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)]">
      <CardContent class="p-4">
        <div class="text-xs text-muted-foreground">{isAr ? 'العروض المتوفرة' : 'Available Offers'}</div>
        <div class="mt-1 font-mono text-xl font-bold text-foreground">
          {data?.stats.availableOffers.toLocaleString() ?? '—'}
        </div>
        <div class="mt-1 text-[11px] text-muted-foreground">
          {isAr ? `من أصل ${data?.stats.totalProducts ?? 150} منتج (${data?.stats.apiProductCount ?? 15} API)` : `Across ${data?.stats.totalProducts ?? 150} products (${data?.stats.apiProductCount ?? 15} API)`}
        </div>
      </CardContent>
    </Card>

    <Card class="border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)]">
      <CardContent class="p-4">
        <div class="text-xs text-muted-foreground">{isAr ? 'عروض الموردين والكومبو' : 'Deals & Combos'}</div>
        <div class="mt-1 font-mono text-xl font-bold text-foreground">
          {(data?.stats.supplierDiscountCount ?? 0) + (data?.stats.bulkDiscountCount ?? 0) + (data?.stats.comboCount ?? 0)}
        </div>
        <div class="mt-1 text-[11px] text-muted-foreground">
          {isAr
            ? `${data?.stats.supplierDiscountCount ?? 0} مخفض · ${data?.stats.bulkDiscountCount ?? 0} جملة · ${data?.stats.comboCount ?? 0} كومبو`
            : `${data?.stats.supplierDiscountCount ?? 0} promo · ${data?.stats.bulkDiscountCount ?? 0} bulk · ${data?.stats.comboCount ?? 0} combo`}
        </div>
      </CardContent>
    </Card>

    <Card class="border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)]">
      <CardContent class="p-4">
        <div class="text-xs text-muted-foreground">{isAr ? 'المعتمد للمتجر' : 'Approved for Store'}</div>
        <div class="mt-1 font-mono text-xl font-bold text-emerald-500">
          {data?.stats.approvedProductsCount ?? 0} / {data?.stats.totalProducts ?? 150}
        </div>
        <div class="mt-1 text-[11px] text-muted-foreground">
          {data?.stats.publishedVersion
            ? isAr
              ? `${data?.stats.approvedCount ?? 0} باقة · نسخة v${data.stats.publishedVersion}`
              : `${data?.stats.approvedCount ?? 0} pkgs · snapshot v${data.stats.publishedVersion}`
            : isAr
              ? `${data?.stats.approvedCount ?? 0} باقة بانتظار التصدير`
              : `${data?.stats.approvedCount ?? 0} pkgs pending export`}
        </div>
      </CardContent>
    </Card>

    <Card class="border-emerald-500/30 bg-emerald-500/[0.04]">
      <CardContent class="flex h-full flex-col justify-between gap-2 p-4">
        <div class="text-xs font-medium text-emerald-600 dark:text-emerald-400">
          {isAr ? 'النشر والتحديث التلقائي للمتجر' : 'Curate & Export Clean Store'}
        </div>
        <div class="flex flex-col gap-1.5">
          <Button
            size="sm"
            class="w-full"
            disabled={curating || exporting}
            onclick={autoCurateAndExport}
          >
            <Sparkles size={13} class="me-1.5" />
            {curating
              ? isAr
                ? 'جاري الترتيب والتصدير...'
                : 'Auto-curating...'
              : isAr
                ? `تحديث تلقائي للـ ${data?.stats.totalProducts ?? 150} وتصدير`
                : `Auto-Curate ${data?.stats.totalProducts ?? 150} & Export`}
          </Button>
          <Button
            size="sm"
            variant="outline"
            class="w-full"
            disabled={exporting || (data?.stats.approvedCount ?? 0) === 0}
            onclick={exportApprovedToStore}
          >
            <Store size={13} class="me-1.5" />
            {exporting
              ? isAr
                ? 'جاري التصدير...'
                : 'Exporting...'
              : isAr
                ? 'تصدير الاختيارات الحالية فقط'
                : 'Export Current Approvals'}
          </Button>
        </div>
      </CardContent>
    </Card>
  </div>

  <!-- Section Tabs -->
  <div class="flex flex-wrap items-center gap-2 border-b border-[var(--dash-hairline)] pb-3">
    {#each [
      { id: 'compare', icon: Layers, ar: `مقارنة الموردين والاعتماد (${data?.stats.totalProducts ?? 150})`, en: `Compare & Approve (${data?.stats.totalProducts ?? 150})` },
      { id: 'campaign', icon: Sparkles, ar: `حملة الافتتاح (${launchPct}% / ${smallOfficialPct}%-${largeOfficialPct}%)`, en: `Launch (${launchPct}% vs ${smallOfficialPct}%/${largeOfficialPct}%)` },
      { id: 'supplier-deals', icon: Percent, ar: `العروض المؤقتة (${data?.stats.supplierDiscountCount ?? 0})`, en: `Live Deals (${data?.stats.supplierDiscountCount ?? 0})` },
      { id: 'bulk-deals', icon: Tag, ar: `عروض الجملة (${data?.stats.bulkDiscountCount ?? 0})`, en: `Bulk Discounts (${data?.stats.bulkDiscountCount ?? 0})` },
      { id: 'combos', icon: PackageCheck, ar: `عروض الكومبو (${data?.stats.comboCount ?? 0})`, en: `Combo Bundles (${data?.stats.comboCount ?? 0})` },
      { id: 'new-products', icon: Code2, ar: `منتجات جديدة للمراجعة (${data?.stats.unmatchedCount ?? 0})`, en: `New Supplier Products (${data?.stats.unmatchedCount ?? 0})` },
    ] as tab (tab.id)}
      {@const Icon = tab.icon}
      <Button
        size="sm"
        variant={activeSection === tab.id ? 'default' : 'outline'}
        onclick={() => {
          activeSection = tab.id as ActiveSection;
        }}
      >
        <Icon size={14} class="me-1.5" />
        {isAr ? tab.ar : tab.en}
      </Button>
    {/each}
  </div>

  <!-- TAB 1: Tiered Launch Campaign & YER 550 Controls -->
  {#if activeSection === 'campaign'}
    <div class="grid gap-5 lg:grid-cols-3">
      <Card class="lg:col-span-2 border-[var(--dash-hairline)]">
        <CardHeader>
          <CardTitle class="text-base">
            {isAr ? 'إعدادات سعر الصرف والربح المتدرج وحملة الافتتاح' : 'FX Rate, Tiered Profit Margins & Launch Promo Controls'}
          </CardTitle>
          <CardDescription>
            {isAr
              ? `الأرقام الصغيرة (≤ $${smallThresholdUsd}) بهامش رسمي ${smallOfficialPct}%، والأرقام الكبيرة (> $${smallThresholdUsd}) بهامش رسمي ${largeOfficialPct}% — وخلال حملة الافتتاح يُباع الكل بهامش ${launchPct}% مع إظهار السعر الرسمي مشطوبًا.`
              : `Small items (<= $${smallThresholdUsd}) use ${smallOfficialPct}% official margin and large items (> $${smallThresholdUsd}) use ${largeOfficialPct}% — while launch promo sells all at ${launchPct}% with crossed-out official prices.`}
          </CardDescription>
        </CardHeader>
        <CardContent class="grid gap-4 sm:grid-cols-2">
          <label class="flex flex-col gap-1.5 text-xs font-medium">
            <span>{isAr ? 'سعر الصرف (1 دولار = ر.ي)' : 'Exchange Rate (1 USD → YER)'}</span>
            <Input type="number" min="1" step="5" bind:value={fxUsdYer} />
          </label>

          <label class="flex flex-col gap-1.5 text-xs font-medium">
            <span>{isAr ? 'حالة حملة الافتتاح' : 'Launch Campaign Status'}</span>
            <Button
              type="button"
              variant={campaignEnabled ? 'default' : 'outline'}
              onclick={() => {
                campaignEnabled = !campaignEnabled;
              }}
            >
              <Sparkles size={14} class="me-1.5" />
              {campaignEnabled
                ? isAr
                  ? `مفعّلة الآن — خصم الافتتاح (${launchPct}%) يعمل`
                  : `ACTIVE — ${launchPct}% Launch Promo Live`
                : isAr
                  ? `متوقفة — البيع بالرسمي (${smallOfficialPct}% / ${largeOfficialPct}%)`
                  : `PAUSED — Official (${smallOfficialPct}% / ${largeOfficialPct}%)`}
            </Button>
          </label>

          <label class="flex flex-col gap-1.5 text-xs font-medium">
            <span>{isAr ? 'حد الفصل بين الصغير والكبير ($)' : 'Small vs Large Threshold ($ USD)'}</span>
            <Input type="number" min="0" max="500" step="1" bind:value={smallThresholdUsd} />
          </label>

          <label class="flex flex-col gap-1.5 text-xs font-medium">
            <span>{isAr ? 'نسبة ربح حملة الافتتاح (% — سعر البيع الحالي)' : 'Launch Promo Margin (% — Active Sell Price)'}</span>
            <Input type="number" min="0" max="200" step="1" bind:value={launchPct} />
          </label>

          <label class="flex flex-col gap-1.5 text-xs font-medium">
            <span>{isAr ? `الربح الرسمي للأرقام الصغيرة (≤ $${smallThresholdUsd} — %)` : `Small-Ticket Official Margin (<= $${smallThresholdUsd} — %)`}</span>
            <Input type="number" min="0" max="200" step="1" bind:value={smallOfficialPct} />
          </label>

          <label class="flex flex-col gap-1.5 text-xs font-medium">
            <span>{isAr ? `الربح الرسمي للأرقام الكبيرة (> $${smallThresholdUsd} — %)` : `Large-Ticket Official Margin (> $${smallThresholdUsd} — %)`}</span>
            <Input type="number" min="0" max="200" step="1" bind:value={largeOfficialPct} />
          </label>

          <label class="flex flex-col gap-1.5 text-xs font-medium">
            <span>{isAr ? 'مصاريف إضافية نسبة (%)' : 'Extra Operational Fee (%)'}</span>
            <Input type="number" min="0" max="50" step="0.5" bind:value={extraFeePct} />
          </label>

          <label class="flex flex-col gap-1.5 text-xs font-medium">
            <span>{isAr ? 'الحد الأدنى للربح الصافي (حماية من الخسارة — ر.ي)' : 'Minimum Net Profit Guard (YER)'}</span>
            <Input type="number" min="0" step="50" bind:value={minProfitYer} />
          </label>

          <div class="sm:col-span-2 flex items-end pt-1">
            <Button class="w-full" disabled={savingCampaign} onclick={saveCampaignSettings}>
              <Check size={14} class="me-1.5" />
              {savingCampaign
                ? isAr
                  ? 'جاري الحفظ وتحديث المتجر...'
                  : 'Saving & Updating Store...'
                : isAr
                  ? 'حفظ وتطبيق على كل العروض وتحديث المتجر'
                  : 'Save, Recalculate All Offers & Sync Store'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <!-- Live 2-Tier Simulation Previews ($3 Small vs $15 Large) -->
      <div class="flex flex-col gap-4">
        {#each [smallPreview, largePreview] as sim (sim.usd)}
          <Card class="border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)]">
            <CardHeader class="pb-2">
              <CardTitle class="flex items-center justify-between text-xs">
                <span>
                  {sim.isSmall
                    ? isAr
                      ? `مثال رقم صغير ($${sim.usd} ≤ $${smallThresholdUsd})`
                      : `Small Ticket ($${sim.usd} <= $${smallThresholdUsd})`
                    : isAr
                      ? `مثال رقم كبير ($${sim.usd} > $${smallThresholdUsd})`
                      : `Large Ticket ($${sim.usd} > $${smallThresholdUsd})`}
                </span>
                <Badge variant="outline" class="font-mono text-[10px]">
                  {isAr ? `رسمي ${sim.offPct}%` : `${sim.offPct}% official`}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent class="flex flex-col gap-1.5 text-xs">
              <div class="flex justify-between">
                <span class="text-muted-foreground">{isAr ? 'التكلفة بالريال' : 'Wholesale (YER)'}</span>
                <span class="font-mono">{fmtYer(sim.costYer)}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-muted-foreground">{isAr ? `الرسمي (${sim.offPct}%)` : `Official (${sim.offPct}%)`}</span>
                <span class={`font-mono ${campaignEnabled ? 'text-muted-foreground line-through' : 'font-bold text-foreground'}`}>
                  {fmtYer(sim.official)}
                </span>
              </div>
              <div class="flex justify-between text-sm font-bold">
                <span>{isAr ? 'سعر البيع للعميل' : 'Customer Price'}</span>
                <span class="font-mono text-emerald-500">{fmtYer(sim.active)}</span>
              </div>
              <div class="flex items-center justify-between pt-0.5">
                <span class="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                  {isAr ? 'صافي الربح:' : 'Profit:'} +{fmtYer(sim.profit)} ({fmtUsd(sim.profit / (Number(fxUsdYer) || 550))})
                </span>
                {#if sim.savings > 0}
                  <Badge variant="secondary" class="text-[10px]">-{sim.savings}%</Badge>
                {/if}
              </div>
            </CardContent>
          </Card>
        {/each}
      </div>
    </div>
  {/if}

  <!-- TAB 2: All 102 Products Side-by-Side Supplier Comparison & Quick Approval -->
  {#if activeSection === 'compare'}
    <div class="flex flex-col gap-3 rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-4">
      <div class="flex flex-wrap items-center gap-2.5">
        <div class="relative min-w-[220px] flex-1">
          <Search size={14} class="pointer-events-none absolute top-1/2 start-3 -translate-y-1/2 text-muted-foreground" />
          <Input
            bind:value={searchQuery}
            placeholder={isAr ? 'ابحث عن منتج (ChatGPT، Claude API، شاهد...)' : 'Search product (ChatGPT, Claude API, Prime Video...)'}
            class="ps-9"
          />
        </div>
        <div class="flex items-center gap-1.5">
          <Button size="sm" variant={typeFilter === 'all' ? 'default' : 'outline'} onclick={() => (typeFilter = 'all')}>
            {isAr ? 'الكل' : 'All'}
          </Button>
          <Button size="sm" variant={typeFilter === 'subscriptions' ? 'default' : 'outline'} onclick={() => (typeFilter = 'subscriptions')}>
            {isAr ? 'اشتراكات' : 'Subscriptions'}
          </Button>
          <Button size="sm" variant={typeFilter === 'api' ? 'default' : 'outline'} onclick={() => (typeFilter = 'api')}>
            <Code2 size={13} class="me-1" />
            {isAr ? 'مفاتيح API (11)' : 'API Only (11)'}
          </Button>
          <Button size="sm" variant={availableOnly ? 'secondary' : 'outline'} onclick={() => (availableOnly = !availableOnly)}>
            {isAr ? 'المتوفر فقط' : 'Available Only'}
          </Button>
        </div>
      </div>

      <div class="flex flex-wrap gap-1.5">
        {#each categories as cat (cat.id)}
          <button
            type="button"
            class={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
              categoryFilter === cat.id
                ? 'bg-foreground text-background'
                : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
            onclick={() => (categoryFilter = cat.id)}
          >
            {isAr ? cat.ar : cat.en}
          </button>
        {/each}
      </div>
    </div>

    {#if loading && !data}
      <div class="py-12 text-center text-sm text-muted-foreground">
        {isAr ? 'جاري تحميل العروض ومقارنة الموردين...' : 'Loading supplier offers & comparisons...'}
      </div>
    {:else}
      <div class="flex flex-col gap-2.5">
        {#each filteredComparisons as row (row.slug)}
          {@const expanded = expandedSlug === row.slug}
          <Card class="overflow-hidden border-[var(--dash-hairline)]">
            <button
              type="button"
              class="flex w-full items-center justify-between gap-3 p-4 text-start transition-colors hover:bg-muted/30"
              onclick={() => {
                expandedSlug = expanded ? null : row.slug;
              }}
            >
              <div class="flex min-w-0 items-center gap-3">
                <BrandMark slug={row.slug} label={row.nameEn} size="md" {darkTheme} />
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="font-semibold text-foreground">{isAr ? row.nameAr : row.nameEn}</span>
                    {#if row.isApi}
                      <Badge variant="secondary" class="font-mono text-[10px]">API</Badge>
                    {/if}
                    {#if row.approvedCount > 0}
                      <Badge class="bg-emerald-600 text-[10px] text-white">
                        {isAr ? `معتمد (${row.approvedCount})` : `Approved (${row.approvedCount})`}
                      </Badge>
                    {/if}
                  </div>
                  <div class="mt-0.5 text-xs text-muted-foreground">
                    {isAr
                      ? `${row.availableCount} عرض متوفر · ${row.supplierCount} مورد`
                      : `${row.availableCount} available offers · ${row.supplierCount} suppliers`}
                  </div>
                </div>
              </div>

              <div class="flex shrink-0 items-center gap-4">
                {#if row.cheapest}
                  <div class="hidden text-end sm:block">
                    <div class="text-[11px] text-muted-foreground">
                      {isAr ? `الأرخص: ${row.cheapest.supplierAccountLabel}` : `Best: ${row.cheapest.supplierAccountLabel}`}
                    </div>
                    <div class="flex items-center justify-end gap-2 font-mono text-sm">
                      {#if row.cheapest.quote.launchCampaignActive && row.cheapest.quote.officialPriceYer > row.cheapest.quote.sellPriceYer}
                        <span class="text-xs text-muted-foreground line-through">
                          {fmtYer(row.cheapest.quote.officialPriceYer)}
                        </span>
                      {/if}
                      <span class="font-bold text-foreground">{fmtYer(row.cheapest.quote.sellPriceYer)}</span>
                    </div>
                  </div>
                {/if}
                {#if expanded}
                  <ChevronUp size={16} class="text-muted-foreground" />
                {:else}
                  <ChevronDown size={16} class="text-muted-foreground" />
                {/if}
              </div>
            </button>

            {#if expanded}
              <div class="border-t border-[var(--dash-hairline)] bg-muted/15 p-3">
                <div class="flex flex-col gap-2">
                  {#each row.offers as item (item.offerId)}
                    <div class="flex flex-col gap-2.5 rounded-lg border border-[var(--dash-hairline)] bg-background p-3 lg:flex-row lg:items-center lg:justify-between">
                      <div class="flex min-w-0 flex-1 items-start gap-3">
                        <SupplierMark kind={item.supplierKind} size="sm" />
                        <div class="min-w-0 flex-1">
                          <div class="flex flex-wrap items-center gap-1.5">
                            <span class="text-sm font-semibold text-foreground">
                              {isAr ? item.sanitized.titleAr : item.sanitized.titleEn}
                            </span>
                            <Badge variant="outline" class="text-[10px]">{item.supplierAccountLabel}</Badge>
                            {#if item.sanitized.warrantyKind !== 'none'}
                              <Badge variant="secondary" class="text-[10px] text-emerald-600 dark:text-emerald-400">
                                <ShieldCheck size={11} class="me-1" />
                                {isAr ? item.sanitized.warrantyLabelAr : item.sanitized.warrantyLabelEn}
                              </Badge>
                            {:else}
                              <Badge variant="outline" class="text-[10px] text-muted-foreground">
                                {isAr ? item.sanitized.warrantyLabelAr : item.sanitized.warrantyLabelEn}
                              </Badge>
                            {/if}
                            <Badge variant="outline" class="font-mono text-[10px]">
                              {#if !item.isAvailable}
                                {isAr ? 'غير متوفر' : 'Out of stock'}
                              {:else if item.stockKind === 'on_demand'}
                                {isAr ? 'عند الطلب' : 'On demand'}
                              {:else}
                                {isAr ? `المخزون: ${item.stockQuantity ?? 0}` : `Stock: ${item.stockQuantity ?? 0}`}
                              {/if}
                            </Badge>
                          </div>

                          <p class="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {isAr ? item.sanitized.descriptionAr : item.sanitized.descriptionEn}
                          </p>

                          <div class="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                            <span class="font-mono">
                              {isAr ? 'تكلفة المورد:' : 'Wholesale:'}
                              <strong class="text-foreground">{item.quote.wholesaleOriginal} {item.quote.wholesaleCurrency}</strong>
                              ({fmtYer(item.quote.baseCostYer)})
                            </span>
                            <span class="font-mono">
                              {isAr ? `الرسمي (${item.quote.officialMarkupPercent}%):` : `Official (${item.quote.officialMarkupPercent}%):`}
                              {fmtYer(item.quote.officialPriceYer)}
                            </span>
                            <span class="font-mono text-emerald-600 dark:text-emerald-400">
                              {isAr ? 'ربحكم الصافي:' : 'Net Profit:'} +{fmtYer(item.quote.netProfitYer)} ({fmtUsd(item.quote.netProfitUsd)})
                            </span>
                            <button
                              type="button"
                              class="inline-flex items-center gap-1 underline hover:text-foreground"
                              onclick={() => {
                                showRawForOffer = showRawForOffer === item.offerId ? null : item.offerId;
                              }}
                            >
                              {#if showRawForOffer === item.offerId}
                                <EyeOff size={11} /> {isAr ? 'إخفاء نص المورد' : 'Hide raw'}
                              {:else}
                                <Eye size={11} /> {isAr ? 'النص الأصلي للمورد' : 'Raw supplier text'}
                              {/if}
                            </button>
                          </div>

                          {#if showRawForOffer === item.offerId}
                            <div dir="ltr" class="mt-2 rounded-md border border-dashed border-border bg-muted/40 p-2 font-mono text-[11px] text-muted-foreground">
                              <div class="font-semibold text-foreground">{item.rawName}</div>
                              {#if item.rawDescription}
                                <div class="mt-1 whitespace-pre-wrap">{item.rawDescription.slice(0, 600)}</div>
                              {/if}
                            </div>
                          {/if}
                        </div>
                      </div>

                      <div class="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--dash-hairline)] pt-2 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                        <div class="text-end font-mono">
                          {#if item.quote.launchCampaignActive && item.quote.officialPriceYer > item.quote.sellPriceYer}
                            <div class="text-[11px] text-muted-foreground line-through">
                              {fmtYer(item.quote.officialPriceYer)}
                            </div>
                          {/if}
                          <div class="text-base font-bold text-foreground">{fmtYer(item.quote.sellPriceYer)}</div>
                          <div class="text-[11px] text-muted-foreground">{fmtUsd(item.quote.sellPriceUsd)}</div>
                        </div>

                        <Button
                          size="sm"
                          variant={item.isApproved ? 'secondary' : 'default'}
                          disabled={busyOfferId === item.offerId || !item.isAvailable}
                          onclick={() => toggleApproval(item, row.slug)}
                        >
                          {#if item.isApproved}
                            <Check size={13} class="me-1 text-emerald-500" />
                            {isAr ? 'معتمد ✓' : 'Approved ✓'}
                          {:else}
                            {isAr ? 'اعتماد للمتجر' : 'Approve for Store'}
                          {/if}
                        </Button>
                      </div>
                    </div>
                  {/each}
                </div>
              </div>
            {/if}
          </Card>
        {/each}
      </div>
    {/if}
  {/if}

  <!-- TAB 3, 4, 5, 6: Supplier Deals / Bulk Discounts / Combos / New Unmatched Supplier Products -->
  {#if activeSection === 'supplier-deals' || activeSection === 'bulk-deals' || activeSection === 'combos' || activeSection === 'new-products'}
    {@const items =
      activeSection === 'supplier-deals'
        ? (data?.supplierDeals ?? [])
        : activeSection === 'bulk-deals'
          ? (data?.bulkDeals ?? [])
          : activeSection === 'combos'
            ? (data?.comboDeals ?? [])
            : (data?.unmatchedOffers ?? [])}

    {#if activeSection === 'new-products'}
      <Card class="border-amber-500/30 bg-amber-500/[0.04]">
        <CardContent class="py-3 text-xs text-muted-foreground">
          {isAr
            ? `هذه المنتجات وصلت من مفاتيح الموردين ولم تتطابق مع أي من المنتجات الـ ${data?.stats.totalProducts ?? 150} الحالية — لا تُنشر للمتجر تلقائيًا وتبقى هنا لمراجعتكم فقط.`
            : `These available offers arrived from supplier APIs outside your ${data?.stats.totalProducts ?? 150} catalog brands — held safely here for operator review and never auto-published to the Storefront.`}
        </CardContent>
      </Card>
    {/if}

    {#if items.length === 0}
      <Card class="border-[var(--dash-hairline)]">
        <CardContent class="py-10 text-center text-sm text-muted-foreground">
          {isAr ? 'لا توجد عروض مطابقة في هذا القسم حاليًا.' : 'No offers in this section currently.'}
        </CardContent>
      </Card>
    {:else}
      <div class="grid gap-3 md:grid-cols-2">
        {#each items as item (item.offerId)}
          <Card class="border-[var(--dash-hairline)]">
            <CardContent class="flex flex-col gap-3 p-4">
              <div class="flex items-start justify-between gap-2">
                <div class="flex min-w-0 items-center gap-2.5">
                  {#if item.sanitized.matchedProductSlug}
                    <BrandMark slug={item.sanitized.matchedProductSlug} label={item.sanitized.titleEn} size="sm" {darkTheme} />
                  {:else}
                    <SupplierMark kind={item.supplierKind} size="sm" />
                  {/if}
                  <div class="min-w-0">
                    <div class="truncate text-sm font-semibold text-foreground">
                      {isAr ? item.sanitized.titleAr : item.sanitized.titleEn}
                    </div>
                    <div class="text-[11px] text-muted-foreground">{item.supplierAccountLabel}</div>
                  </div>
                </div>

                {#if item.sanitized.supplierDiscountPercent}
                  <Badge class="bg-amber-500/15 text-amber-600 dark:text-amber-400">
                    -{item.sanitized.supplierDiscountPercent}% {isAr ? 'خصم مورد' : 'Supplier'}
                  </Badge>
                {:else if item.sanitized.isCombo}
                  <Badge variant="secondary">{isAr ? 'كومبو' : 'Combo'}</Badge>
                {:else if item.sanitized.bulkDiscounts.length > 0}
                  <Badge variant="secondary">{isAr ? 'خصم كميات' : 'Bulk Tiers'}</Badge>
                {/if}
              </div>

              <p class="text-xs leading-relaxed text-muted-foreground">
                {isAr ? item.sanitized.descriptionAr : item.sanitized.descriptionEn}
              </p>

              {#if item.sanitized.bulkDiscounts.length > 0}
                <div class="flex flex-wrap gap-1.5">
                  {#each item.sanitized.bulkDiscounts as tier (tier.minQuantity)}
                    <Badge variant="outline" class="font-mono text-[10px]">
                      {tier.minQuantity}+ →
                      {#if tier.discountPercent}
                        -{tier.discountPercent}%
                      {:else if tier.bonusUnits}
                        +{tier.bonusUnits} {isAr ? 'مجاني' : 'bonus'}
                      {:else if tier.unitPrice}
                        ${tier.unitPrice}
                      {/if}
                    </Badge>
                  {/each}
                </div>
              {/if}

              <div class="flex items-center justify-between border-t border-[var(--dash-hairline)] pt-2.5">
                <div class="font-mono text-xs">
                  <div class="text-muted-foreground">
                    {item.quote.wholesaleOriginal} {item.quote.wholesaleCurrency} →
                    <strong class="text-foreground">{fmtYer(item.quote.sellPriceYer)}</strong>
                  </div>
                  <div class="text-emerald-600 dark:text-emerald-400">
                    {isAr ? 'صافي الربح:' : 'Profit:'} +{fmtYer(item.quote.netProfitYer)}
                  </div>
                </div>

                {#if item.sanitized.matchedProductSlug}
                  <Button
                    size="sm"
                    variant={item.isApproved ? 'secondary' : 'default'}
                    disabled={busyOfferId === item.offerId || !item.isAvailable}
                    onclick={() => toggleApproval(item)}
                  >
                    {item.isApproved ? (isAr ? 'معتمد ✓' : 'Approved ✓') : isAr ? 'اعتماد للمتجر' : 'Approve'}
                  </Button>
                {:else}
                  <Badge variant="outline" class="text-[10px]">
                    {activeSection === 'new-products'
                      ? isAr
                        ? 'منتج جديد بانتظار المراجعة'
                        : 'New product for review'
                      : isAr
                        ? 'مراجعة يدوية (كومبو)'
                        : 'Manual review (combo)'}
                  </Badge>
                {/if}
              </div>
            </CardContent>
          </Card>
        {/each}
      </div>
    {/if}
  {/if}
</div>
