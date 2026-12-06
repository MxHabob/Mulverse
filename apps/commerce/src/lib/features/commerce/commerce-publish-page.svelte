<script lang="ts">
  import { getContext } from 'svelte';
  import { createQuery, useQueryClient } from '@tanstack/svelte-query';
  import {
    AlertTriangle,
    CheckCircle2,
    GitCompareArrows,
    History,
    Rocket,
    RotateCcw,
  } from '@lucide/svelte';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import {
    commerceOverviewQueryOptions,
    isCommerceForbidden,
    publishHistoryQueryOptions,
    publishPreviewQueryOptions,
    runPublishCatalog,
    runRollbackCatalog,
    workspaceCatalogQueryOptions,
  } from '#lib/commerce-queries.js';
  import { m } from '#lib/paraglide/messages.js';
  import MulverseLoader from '#lib/components/mulverse-loader.svelte';
  import BrandMark from './brand-mark.svelte';
  import CommerceSubnav from './commerce-subnav.svelte';
  import {
    activationLabel,
    formatDurationText,
    formatNumber,
    formatPriceAmount,
    formatShortDate,
    getSupplierIdentity,
  } from './commerce-utils.js';

  const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
  const queryClient = useQueryClient();
  const locale = $derived(dashboard.state.locale.current);
  const darkTheme = $derived(dashboard.state.darkTheme);

  function tr(fn: () => string): string {
    void locale;
    return fn();
  }

  let displayCurrency = $state('YER');
  let previewLang = $state<'ar' | 'en'>('ar');
  let selectedCategory = $state('');
  let publishNotes = $state('');
  let publishing = $state(false);
  let confirmPublish = $state(false);
  let rollbackConfirmVersion = $state<number | null>(null);
  let rollingBack = $state(false);

  $effect(() => {
    displayCurrency;
    confirmPublish = false;
  });

  const overviewQuery = createQuery(() => commerceOverviewQueryOptions());
  const previewQuery = createQuery(() => publishPreviewQueryOptions(displayCurrency));
  const workspaceQuery = createQuery(() => workspaceCatalogQueryOptions(displayCurrency));
  const historyQuery = createQuery(() => publishHistoryQueryOptions());

  const overview = $derived(overviewQuery.data);
  const preview = $derived(previewQuery.data);
  const workspace = $derived(workspaceQuery.data ?? []);
  const history = $derived(historyQuery.data ?? []);
  const accessDenied = $derived(
    isCommerceForbidden(overviewQuery.error) || isCommerceForbidden(previewQuery.error),
  );

  // Admin-only financial verification lookup (never part of PublicStoreCatalogDto)
  const workspacePkgById = $derived.by(() => {
    const map = new Map<string, (typeof workspace)[number]['packages'][number]>();
    for (const prod of workspace) {
      for (const pkg of prod.packages) {
        map.set(pkg.package.id, pkg);
      }
    }
    return map;
  });

  const previewCategories = $derived(preview?.draft_catalog.categories ?? []);
  const previewProducts = $derived.by(() => {
    const prods = preview?.draft_catalog.products ?? [];
    return selectedCategory ? prods.filter((p) => p.category_id === selectedCategory) : prods;
  });

  async function handlePublish(): Promise<void> {
    if (!confirmPublish) {
      confirmPublish = true;
      return;
    }
    publishing = true;
    try {
      const snap = await runPublishCatalog(queryClient, displayCurrency, publishNotes.trim());
      confirmPublish = false;
      publishNotes = '';
      dashboard.notify(
        locale === 'ar'
          ? `تم نشر الإصدار v${snap.version} إلى المتجر العام بنجاح.`
          : `Published storefront catalog snapshot v${snap.version}.`,
      );
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذّر نشر الكتالوج' : 'Failed to publish catalog snapshot'),
        'error',
      );
    } finally {
      publishing = false;
    }
  }

  async function handleRollback(version: number): Promise<void> {
    if (rollbackConfirmVersion !== version) {
      rollbackConfirmVersion = version;
      return;
    }
    rollingBack = true;
    try {
      const snap = await runRollbackCatalog(queryClient, version);
      rollbackConfirmVersion = null;
      dashboard.notify(
        locale === 'ar'
          ? `تم التراجع إلى النسخة v${version} (الإصدار الحالي v${snap.version}).`
          : `Rolled back to v${version} as active snapshot v${snap.version}.`,
      );
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذّر التراجع إلى النسخة السابقة' : 'Failed to roll back snapshot'),
        'error',
      );
    } finally {
      rollingBack = false;
    }
  }

  function localizePreviewStockState(
    state: string | null | undefined,
    available: boolean,
    qty: number | null | undefined,
    lang: 'ar' | 'en',
  ): string {
    if (!available || state === 'out_of_stock') {
      return lang === 'ar' ? 'نفد المخزون' : 'Out of Stock';
    }
    switch (state) {
      case 'unlimited':
        return lang === 'ar' ? 'غير محدود' : 'Unlimited';
      case 'on_demand':
        return lang === 'ar' ? 'عند الطلب' : 'On Demand';
      case 'low_stock':
        return lang === 'ar'
          ? `مخزون منخفض (${qty ?? 0})`
          : `Low Stock (${qty ?? 0})`;
      case 'in_stock':
      case 'finite':
      case 'available':
      default:
        return qty !== null && qty !== undefined
          ? (lang === 'ar' ? `متاح (${qty})` : `In Stock (${qty})`)
          : (lang === 'ar' ? 'متاح' : 'Available');
    }
  }

  function refreshAll(): void {
    void Promise.all([
      previewQuery.refetch(),
      workspaceQuery.refetch(),
      historyQuery.refetch(),
      overviewQuery.refetch(),
    ]);
  }
</script>

<section class="grid min-w-0 w-full gap-5">
  <CommerceSubnav
    activeTab="publish"
    {overview}
    {accessDenied}
    title={tr(m.dashboard_commerce_publish)}
    breadcrumbs={[
      { label: tr(m.dashboard_commerce_console), href: '/' },
      { label: tr(m.dashboard_commerce_publish) },
    ]}
    onRefresh={refreshAll}
    refreshing={previewQuery.isFetching || historyQuery.isFetching}
  />

  <!-- Readiness Summary & Explicit Publish Box -->
  <div class="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-3">
    <Card class="min-w-0 lg:col-span-2">
      <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-3.5">
        <div class="flex min-w-0 items-center gap-2">
          <GitCompareArrows size={16} class="shrink-0 text-primary" />
          <CardTitle class="text-base font-semibold">{tr(m.commerce_publish_preview_title)}</CardTitle>
        </div>
        <select
          aria-label={locale === 'ar' ? 'عملة المعاينة والنشر' : 'Preview currency'}
          class="h-8 rounded-md border border-input bg-background px-2.5 font-mono text-xs font-semibold"
          bind:value={displayCurrency}
        >
          <option value="YER">YER</option>
          <option value="USD">USD</option>
          <option value="SAR">SAR</option>
        </select>
      </CardHeader>

      <CardContent class="grid gap-4 p-5">
        {#if previewQuery.isLoading}
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {#each [0, 1, 2, 3] as idx (idx)}
              <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3">
                <div class="h-3 w-20 animate-pulse rounded bg-muted"></div>
                <div class="mt-2 h-6 w-16 animate-pulse rounded bg-muted"></div>
              </div>
            {/each}
          </div>
          <MulverseLoader
            variant="section"
            size="sm"
            label={locale === 'ar' ? 'جارٍ فحص جاهزية الكتالوج للنشر...' : 'Evaluating publish readiness preview...'}
          />
        {:else if previewQuery.isError && !accessDenied}
          <div class="flex flex-col items-center gap-2.5 py-8 text-center text-xs">
            <AlertTriangle size={18} class="text-destructive" />
            <p class="m-0 font-medium text-foreground">
              {locale === 'ar' ? 'تعذّر تحميل معاينة النشر.' : 'Failed to load catalog publish preview.'}
            </p>
            <Button size="xs" variant="outline" onclick={refreshAll}>
              {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
            </Button>
          </div>
        {:else}
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3">
              <div class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'الإصدار الحي' : 'Live Version'}</div>
              <div class="dash-nums mt-0.5 font-mono text-base font-semibold sm:text-lg">
                {#if preview?.active_version}
                  v{preview.active_version}
                {:else}
                  <span class="font-sans text-sm text-muted-foreground">
                    {locale === 'ar' ? 'غير منشور بعد' : 'Not published yet'}
                  </span>
                {/if}
              </div>
            </div>
            <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3">
              <div class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'الإصدار القادم' : 'Next Snapshot'}</div>
              <div class="dash-nums mt-0.5 font-mono text-lg font-semibold text-foreground" dir="ltr">
                v{preview?.next_version ?? 1}
              </div>
            </div>
            <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3">
              <div class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'المنتجات / الباقات الجاهزة' : 'Ready Products / Packages'}</div>
              <div class="dash-nums mt-0.5 text-lg font-semibold">
                {formatNumber(preview?.ready_products_count ?? 0, locale)} / {formatNumber(preview?.ready_packages_count ?? 0, locale)}
              </div>
            </div>
            <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3">
              <div class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'التعديلات المعلقة' : 'Pending Diffs'}</div>
              <div class="dash-nums mt-0.5 text-lg font-semibold">{formatNumber(preview?.changes.length ?? 0, locale)}</div>
            </div>
          </div>

          {#if (preview?.blocked_packages.length ?? 0) > 0}
            <div class="grid gap-2 rounded-xl border border-amber-500/40 bg-amber-500/5 p-3.5 text-xs">
              <div class="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-300">
                <AlertTriangle size={14} />
                <span>{tr(m.commerce_blocked_packages_title)} ({formatNumber(preview?.blocked_packages.length ?? 0, locale)})</span>
              </div>
              <div class="grid gap-1">
                {#each preview?.blocked_packages ?? [] as blk (blk.package_id)}
                  <div class="flex flex-wrap items-center justify-between gap-2 rounded bg-background/80 px-2.5 py-1.5">
                    <span class="font-mono font-medium" dir="ltr">{blk.product_slug} / {blk.package_slug}</span>
                    <span class="text-muted-foreground">{blk.reason}</span>
                  </div>
                {/each}
              </div>
            </div>
          {/if}

          {#if (preview?.changes.length ?? 0) === 0}
            <div class="flex items-start gap-2 rounded-lg border border-border/70 p-3 text-xs text-muted-foreground">
              {#if preview?.active_version}
                <CheckCircle2 size={14} class="mt-0.5 shrink-0 text-emerald-500" />
                <span>
                  {locale === 'ar'
                    ? `المسودة مطابقة للإصدار المنشور حالياً (v${preview.active_version}) بدون فروق أسعار أو توفر.`
                    : `Draft catalog matches the currently published snapshot (v${preview.active_version}) with zero package deltas.`}
                </span>
              {:else}
                <AlertTriangle size={14} class="mt-0.5 shrink-0 text-amber-500" />
                <span>
                  {locale === 'ar'
                    ? 'لم يُنشر أي إصدار للمتجر بعد، ولا توجد باقات جاهزة في المسودة حالياً. أنشئ منتجاً وباقة مربوطة بمورّد من صفحة الكتالوج أولاً.'
                    : 'No storefront snapshot has been published yet, and there are no ready packages in the draft catalog. Create a canonical product and package in Catalog first.'}
                </span>
              {/if}
            </div>
          {:else}
            <div class="overflow-x-auto rounded-lg border border-border/70">
              <table class="w-full text-start text-xs">
                <thead class="border-b border-border/60 bg-muted/40 text-muted-foreground">
                  <tr>
                    <th class="px-3.5 py-2 text-start font-medium">{locale === 'ar' ? 'التغيير' : 'Delta'}</th>
                    <th class="px-3.5 py-2 text-start font-medium">{locale === 'ar' ? 'الباقة' : 'Package'}</th>
                    <th class="px-3.5 py-2 text-end font-medium">{locale === 'ar' ? 'السعر' : 'Price Diff'}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border/50">
                  {#each preview?.changes ?? [] as item (`${item.product_slug}:${item.package_slug}`)}
                    <tr>
                      <td class="px-3.5 py-2">
                        <Badge variant={item.change === 'added' ? 'success' : item.change === 'removed' ? 'failure' : 'warning'} class="text-[10px]">
                          {item.change === 'added'
                            ? (locale === 'ar' ? 'مضاف' : 'Added')
                            : item.change === 'removed'
                              ? (locale === 'ar' ? 'محذوف' : 'Removed')
                              : (locale === 'ar' ? 'معدّل' : 'Modified')}
                        </Badge>
                      </td>
                      <td class="px-3.5 py-2 font-mono" dir="ltr">{item.product_slug} / {item.package_slug}</td>
                      <td class="dash-nums px-3.5 py-2 text-end font-mono" dir="ltr">
                        {#if item.previous_price}
                          <span class="me-1.5 text-muted-foreground line-through">
                            {formatPriceAmount(item.previous_price, item.currency, locale)}
                          </span>
                        {/if}
                        {#if item.new_price}
                          <strong class="text-foreground">{formatPriceAmount(item.new_price, item.currency, locale)}</strong>
                        {:else}
                          <span>—</span>
                        {/if}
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

    <!-- Explicit Approval Gate Card -->
    <Card class="h-fit min-w-0">
      <CardHeader class="border-b border-border/60 px-5 py-3.5">
        <div class="flex items-center gap-2">
          <Rocket size={16} class="shrink-0 text-primary" />
          <CardTitle class="text-base font-semibold">{tr(m.commerce_approve_publish)}</CardTitle>
        </div>
      </CardHeader>
      <CardContent class="grid gap-3.5 p-5 text-xs">
        <p class="m-0 text-muted-foreground">
          {locale === 'ar'
            ? 'لن يتغير المتجر العام تلقائياً. اعتماد النشر يُنشئ نسخة ثابتة ومنقّحة تماماً من بيانات الموردين والأسعار.'
            : 'Customer-facing catalog never auto-updates. Approving creates a new sanitized immutable snapshot strictly stripped of supplier & margin internals.'}
        </p>
        <p class="m-0 rounded-md border border-border/50 bg-muted/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          {locale === 'ar'
            ? 'يتم حفظ النسخة تلقائياً في اللقطة المدمجة للمتجر (جاهزة للنشر الفوري على Vercel) وكذلك عبر نقطة الـ API العامة للمزامنة الحية.'
            : 'Publishing syncs the sanitized snapshot to apps/store for standalone Vercel deploys and serves live via /local-api/api/v1/public/store/catalog.'}
        </p>
        <div class="grid gap-1.5">
          <Label for="pub-notes">{locale === 'ar' ? 'ملاحظات الإصدار (اختياري)' : 'Release Notes (Optional)'}</Label>
          <Input
            id="pub-notes"
            bind:value={publishNotes}
            placeholder={locale === 'ar' ? 'مثال: تحديث أسعار الصرف وباقات AI' : 'e.g. Updated AI FX rates'}
          />
        </div>
        <Button
          variant={confirmPublish ? 'default' : 'outline'}
          onclick={handlePublish}
          disabled={publishing || accessDenied || previewQuery.isLoading || (preview?.ready_packages_count ?? 0) === 0}
        >
          <Rocket size={14} />
          {#if publishing}
            ...
          {:else if confirmPublish}
            {locale === 'ar' ? `تأكيد نشر v${preview?.next_version ?? 1} الآن` : `Confirm Publish v${preview?.next_version ?? 1}`}
          {:else}
            {tr(m.commerce_approve_publish)}
          {/if}
        </Button>
        {#if !previewQuery.isLoading && !accessDenied && (preview?.ready_packages_count ?? 0) === 0}
          <p class="m-0 text-[11px] leading-relaxed text-muted-foreground">
            {locale === 'ar'
              ? 'زر النشر معطّل لأن المسودة لا تحتوي على باقات جاهزة ومرئية بعد. أنشئ منتجاً وباقة في قسم الكتالوج أولاً.'
              : 'Publishing requires at least one visible, ready package priced cleanly in the Catalog workspace.'}
          </p>
        {/if}
        {#if confirmPublish}
          <Button size="xs" variant="ghost" onclick={() => (confirmPublish = false)}>
            {tr(m.dashboard_cancel)}
          </Button>
        {/if}
      </CardContent>
    </Card>
  </div>

  <!-- Sanitized Storefront Preview -->
  <Card class="min-w-0">
    <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-3.5">
      <CardTitle class="text-base font-semibold">{tr(m.commerce_storefront_preview_title)}</CardTitle>
      <div class="flex flex-wrap items-center gap-2">
        <Button size="xs" variant={previewLang === 'ar' ? 'default' : 'outline'} onclick={() => (previewLang = 'ar')}>العربية</Button>
        <Button size="xs" variant={previewLang === 'en' ? 'default' : 'outline'} onclick={() => (previewLang = 'en')}>English</Button>
      </div>
    </CardHeader>
    <CardContent class="grid gap-4 p-5" dir={previewLang === 'ar' ? 'rtl' : 'ltr'}>
      {#if previewQuery.isLoading}
        <MulverseLoader
          variant="section"
          size="sm"
          label={previewLang === 'ar' ? 'جارٍ تحميل معاينة المتجر...' : 'Loading storefront preview...'}
        />
      {:else}
        <div class="flex flex-wrap gap-1.5">
          <Button size="xs" variant={selectedCategory === '' ? 'default' : 'outline'} onclick={() => (selectedCategory = '')}>
            {previewLang === 'ar' ? 'الكل' : 'All'}
          </Button>
          {#each previewCategories as cat (cat.id)}
            <Button size="xs" variant={selectedCategory === cat.id ? 'default' : 'outline'} onclick={() => (selectedCategory = cat.id)}>
              {previewLang === 'ar' ? cat.name_ar : cat.name_en}
            </Button>
          {/each}
        </div>

        {#if previewProducts.length === 0}
          <p class="m-0 py-6 text-center text-xs text-muted-foreground">
            {previewLang === 'ar'
              ? 'لا توجد منتجات جاهزة في المعاينة حالياً.'
              : 'No ready visible products pass publish readiness checks yet.'}
          </p>
        {:else}
          <div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {#each previewProducts as prod (prod.id)}
              <div class="grid content-start gap-3 rounded-xl border border-border/80 bg-card p-4">
                <div class="flex items-start gap-3">
                  <BrandMark slug={prod.brand_slug ?? prod.slug} label={prod.name_en} {darkTheme} />
                  <div class="grid min-w-0 gap-0.5">
                    <span class="text-sm font-semibold">{previewLang === 'ar' ? prod.name_ar : prod.name_en}</span>
                    <span class="line-clamp-2 text-xs text-muted-foreground">
                      {previewLang === 'ar' ? prod.description_ar : prod.description_en}
                    </span>
                  </div>
                </div>
                <div class="grid gap-2">
                  {#each prod.packages as pkg (pkg.id)}
                    {@const wsPkg = workspacePkgById.get(pkg.id)}
                    {@const primaryOffer = wsPkg?.linked_offers.find((l) => l.link.role === 'primary' && l.link.is_active) ?? wsPkg?.linked_offers[0]}
                    <div class="grid gap-1.5 rounded-lg border border-border/60 bg-muted/25 px-3 py-2.5 text-xs">
                      <div class="flex items-start justify-between gap-2">
                        <div class="grid min-w-0 gap-0.5">
                          <span class="truncate font-medium text-foreground">{previewLang === 'ar' ? pkg.name_ar : pkg.name_en}</span>
                          <span class="text-[11px] text-muted-foreground">
                            {formatDurationText(pkg.duration_value, pkg.duration_unit, previewLang)} · {activationLabel(pkg.activation_mode, previewLang)}
                            {#if pkg.account_type} · {pkg.account_type}{/if}
                            {#if pkg.delivery_mode} · {pkg.delivery_mode}{/if}
                          </span>
                          <div class="mt-0.5 flex flex-wrap gap-1">
                            {#if pkg.warranty_days || pkg.warranty_label_ar || pkg.warranty_label_en}
                              <Badge variant="info" class="text-[10px]">
                                {previewLang === 'ar'
                                  ? (pkg.warranty_label_ar || `ضمان ${pkg.warranty_days ?? 0} يوم`)
                                  : (pkg.warranty_label_en || `${pkg.warranty_days ?? 0}d warranty`)}
                              </Badge>
                            {/if}
                            {#if pkg.min_quantity && (pkg.min_quantity > 1 || pkg.max_quantity)}
                              <Badge variant="outline" class="font-mono text-[10px]">
                                {previewLang === 'ar' ? 'الكمية' : 'Qty'}: {pkg.min_quantity}–{pkg.max_quantity ?? '∞'}
                              </Badge>
                            {/if}
                            {#each pkg.attributes ?? [] as attr (attr.id)}
                              <Badge variant="outline" class="text-[10px]">
                                {previewLang === 'ar' ? `${attr.label_ar}: ${attr.value_ar}` : `${attr.label_en}: ${attr.value_en}`}
                              </Badge>
                            {/each}
                          </div>
                          {#if pkg.reliability_note_ar || pkg.reliability_note_en}
                            <span class="text-[10.5px] text-emerald-700 dark:text-emerald-300">
                              {previewLang === 'ar' ? (pkg.reliability_note_ar || pkg.reliability_note_en) : (pkg.reliability_note_en || pkg.reliability_note_ar)}
                            </span>
                          {/if}
                        </div>
                        <div class="shrink-0 text-end">
                          <div class="dash-nums font-mono font-semibold text-foreground" dir="ltr">
                            {formatPriceAmount(pkg.price_amount, pkg.price_currency, previewLang)}
                          </div>
                          <Badge variant={pkg.available ? (pkg.stock_state === 'low_stock' ? 'warning' : 'success') : 'secondary'} class="text-[10px]">
                            {localizePreviewStockState(pkg.stock_state, pkg.available, pkg.available_quantity, previewLang)}
                          </Badge>
                        </div>
                      </div>

                      <!-- Admin-only Financial Verification Strip (NEVER emitted in public storefront payload) -->
                      {#if wsPkg?.pricing_preview}
                        <div class="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-1.5 text-[10.5px] text-muted-foreground">
                          <span class="truncate">
                            {#if primaryOffer}
                              {locale === 'ar' ? 'المورد:' : 'Source:'} {getSupplierIdentity(primaryOffer.supplier_kind).name} · {primaryOffer.offer.wholesale_cost} {primaryOffer.offer.wholesale_currency}
                            {:else}
                              {locale === 'ar' ? 'المصدر: تسعير يدوي' : 'Source: Manual Pricing'}
                            {/if}
                          </span>
                          <span class="dash-nums font-mono text-emerald-700 dark:text-emerald-300" dir="ltr">
                            {locale === 'ar' ? 'التكلفة المحملة:' : 'Landed:'} {wsPkg.pricing_preview.landed_cost} · {locale === 'ar' ? 'صافي الربح:' : 'Net Profit:'} {wsPkg.pricing_preview.net_profit} {wsPkg.pricing_preview.display_currency} ({wsPkg.pricing_preview.actual_margin_percent}%) · FX {wsPkg.pricing_preview.fx_rate_used}
                          </span>
                        </div>
                      {/if}
                    </div>
                  {/each}
                </div>
              </div>
            {/each}
          </div>
        {/if}
      {/if}
    </CardContent>
  </Card>

  <!-- Immutable History & Rollback -->
  <Card class="min-w-0">
    <CardHeader class="border-b border-border/60 px-5 py-3.5">
      <div class="flex items-center gap-2">
        <History size={16} class="shrink-0 text-primary" />
        <CardTitle class="text-base font-semibold">{tr(m.commerce_publish_history_title)}</CardTitle>
      </div>
    </CardHeader>
    <CardContent class="p-0">
      {#if historyQuery.isLoading}
        <MulverseLoader
          variant="section"
          size="sm"
          label={locale === 'ar' ? 'جارٍ تحميل سجل الإصدارات...' : 'Loading snapshot history...'}
        />
      {:else if historyQuery.isError && !accessDenied}
        <div class="flex flex-col items-center gap-2.5 p-6 text-center text-xs">
          <AlertTriangle size={16} class="text-destructive" />
          <p class="m-0 text-muted-foreground">
            {locale === 'ar' ? 'تعذّر تحميل سجل الإصدارات.' : 'Failed to load publish history.'}
          </p>
          <Button size="xs" variant="outline" onclick={refreshAll}>
            {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
          </Button>
        </div>
      {:else if history.length === 0}
        <p class="m-0 p-6 text-center text-xs text-muted-foreground">
          {locale === 'ar' ? 'لم يتم نشر أي نسخة للمتجر بعد.' : 'No storefront snapshots published yet.'}
        </p>
      {:else}
        <div class="divide-y divide-border/50">
          {#each history as snap (snap.id)}
            <div class="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs hover:bg-muted/20">
              <div class="flex flex-wrap items-center gap-2">
                <Badge variant={snap.is_active ? 'lime' : 'outline'} class="font-mono text-[11px]">
                  v{snap.version}
                </Badge>
                {#if snap.is_active}
                  <Badge variant="success" class="text-[10px]">{locale === 'ar' ? 'نشط حالياً' : 'Active'}</Badge>
                {/if}
                {#if snap.rolled_back_from_version}
                  <Badge variant="secondary" class="text-[10px]">
                    {locale === 'ar' ? `تراجع عن v${snap.rolled_back_from_version}` : `Rollback of v${snap.rolled_back_from_version}`}
                  </Badge>
                {/if}
                <span class="text-muted-foreground">{snap.notes ?? '—'}</span>
                <span class="text-[11px] text-muted-foreground">· {formatShortDate(snap.published_at, locale)}</span>
              </div>
              {#if !snap.is_active}
                <Button
                  size="xs"
                  variant={rollbackConfirmVersion === snap.version ? 'destructive' : 'outline'}
                  onclick={() => handleRollback(snap.version)}
                  disabled={rollingBack || accessDenied}
                >
                  <RotateCcw size={12} />
                  {rollbackConfirmVersion === snap.version
                    ? locale === 'ar' ? `تأكيد التراجع إلى v${snap.version}؟` : `Confirm Rollback to v${snap.version}`
                    : tr(m.commerce_rollback_btn)}
                </Button>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
    </CardContent>
  </Card>
</section>
