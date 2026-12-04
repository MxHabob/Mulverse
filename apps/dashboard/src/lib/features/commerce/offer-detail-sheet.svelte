<script lang="ts">
  import { goto } from '$app/navigation';
  import {
    AlertTriangle,
    ArrowUpRight,
    ChevronDown,
    Clock,
    GitCompareArrows,
    Layers,
    PackageCheck,
    ShieldCheck,
    Sparkles,
    Tag,
    X,
  } from '@lucide/svelte';
  import type { SupplierAccountSummary, SupplierOfferAdminDto } from '@mulverse/sdk';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import { m } from '#lib/paraglide/messages.js';
  import BrandMark from './brand-mark.svelte';
  import SupplierMark from './supplier-mark.svelte';
  import {
    activationLabel,
    classificationBadgeVariant,
    classificationLabel,
    deliveryModeLabel,
    formatDurationText,
    formatFullDate,
    formatNumber,
    formatPriceAmount,
    formatStockSummary,
    getSupplierIdentity,
    safeParseJson,
    stockKindLabel,
    type Locale,
  } from './commerce-utils.js';

  type Props = {
    open?: boolean;
    item: SupplierOfferAdminDto | null;
    account?: SupplierAccountSummary | null;
    locale: Locale;
    darkTheme?: boolean;
    onCurate?: (item: SupplierOfferAdminDto) => void;
    onCompare?: (item: SupplierOfferAdminDto) => void;
  };

  let {
    open = $bindable(false),
    item,
    account = null,
    locale,
    darkTheme = false,
    onCurate,
    onCompare,
  }: Props = $props();

  const supplierInfo = $derived(item ? getSupplierIdentity(item.supplier_kind) : null);
  const stockMeta = $derived(item ? formatStockSummary(item.offer, locale) : null);

  function tr(fn: () => string): string {
    void locale;
    return fn();
  }
  const parsedRequirements = $derived(item ? safeParseJson(item.offer.requirements_json) : null);
  const parsedPromotions = $derived(item ? safeParseJson(item.offer.promotions_json) : null);
  const parsedRawMetadata = $derived(item ? safeParseJson(item.offer.raw_metadata_json) : null);

  function handleCompare(): void {
    if (!item) return;
    if (onCompare) {
      onCompare(item);
      open = false;
      return;
    }
    open = false;
    void goto(`/commerce/compare?pin=${encodeURIComponent(item.offer.id)}`);
  }

  function handleCurate(): void {
    if (!item || item.offer.is_excluded) return;
    if (onCurate) {
      onCurate(item);
      open = false;
      return;
    }
    open = false;
    void goto(`/commerce/catalog?curate=${encodeURIComponent(item.offer.id)}`);
  }
</script>

<Sheet bind:open>
  <SheetContent side="end" class="flex w-full max-w-2xl flex-col gap-0 p-0" showCloseButton={false}>
    {#if item && supplierInfo && stockMeta}
      <SheetHeader class="flex-row items-start justify-between gap-3 border-b border-[var(--dash-hairline)] px-5 py-4">
        <div class="flex min-w-0 items-start gap-3">
          <BrandMark slug={item.suggested_brand_slug} label={item.offer.name} size="lg" {darkTheme} />
          <div class="grid min-w-0 gap-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[11px] font-medium text-muted-foreground">{tr(m.commerce_offer_details)}</span>
              <span class="text-muted-foreground/50">·</span>
              <span class="font-mono text-[11px] text-muted-foreground" dir="ltr">
                #{item.offer.external_product_id}
              </span>
            </div>
            <SheetTitle class="text-base leading-snug font-semibold text-foreground" dir="auto">
              {item.offer.name}
            </SheetTitle>
            <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span class="inline-flex items-center gap-1.5 rounded-full border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] px-2 py-0.5 text-[11px] font-medium">
                <SupplierMark kind={item.supplier_kind} size="xs" />
                <span>{supplierInfo.name}</span>
                <span class="text-muted-foreground">·</span>
                <span class="text-muted-foreground">{item.supplier_account_label}</span>
              </span>
              {#if item.suggested_brand_slug}
                <Badge variant="outline" class="gap-1 text-[10px]">
                  <Sparkles size={10} />
                  {item.suggested_brand_slug}
                </Badge>
              {/if}
              <Badge variant={classificationBadgeVariant(item.offer.product_classification)} class="text-[10px]">
                {classificationLabel(item.offer.product_classification, locale)}
              </Badge>
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={tr(m.dashboard_close_dialog)}
          onclick={() => {
            open = false;
          }}
        >
          <X size={15} />
        </Button>
      </SheetHeader>

      <div class="flex-1 space-y-5 overflow-y-auto p-5">
        {#if item.offer.is_excluded}
          <div class="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/8 p-3.5 text-xs">
            <AlertTriangle size={16} class="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div class="grid gap-0.5">
              <strong class="text-foreground">
                {locale === 'ar' ? 'عرض مستبعد من الكتالوج التجاري' : 'Excluded from Commercial Catalog'}
              </strong>
              <span class="text-muted-foreground">
                {locale === 'ar' ? 'سبب الاستبعاد:' : 'Exclusion reason:'}
                <code class="font-mono text-foreground">{item.offer.exclusion_reason ?? 'excluded'}</code>
              </span>
            </div>
          </div>
        {/if}

        <!-- Section 1: Core Commercial Terms -->
        <section class="grid gap-3">
          <h3 class="m-0 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            <Tag size={12} />
            {locale === 'ar' ? 'المواصفات التجارية والسعر الأصلي' : 'Commercial Terms & Original Pricing'}
          </h3>
          <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3.5">
              <div class="text-[11px] text-muted-foreground">
                {locale === 'ar' ? 'سعر الشراء الأصلي من المورّد' : 'Original Supplier Purchase Price'}
              </div>
              <div class="dash-nums mt-1 font-mono text-lg font-semibold text-foreground" dir="ltr">
                {formatPriceAmount(item.offer.wholesale_cost, item.offer.wholesale_currency, locale)}
              </div>
              <div class="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
                {#if item.offer.price_per > 1}
                  <span>
                    {locale === 'ar'
                      ? `لكل ${formatNumber(item.offer.price_per, locale)} وحدة`
                      : `Per ${formatNumber(item.offer.price_per, locale)} units`}
                  </span>
                {/if}
                {#if item.offer.reference_retail_price}
                  <span dir="ltr">
                    {locale === 'ar' ? 'سعر مرجعي:' : 'Retail Ref:'}
                    {formatPriceAmount(item.offer.reference_retail_price, item.offer.wholesale_currency, locale)}
                  </span>
                {/if}
              </div>
            </div>

            <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3.5">
              <div class="text-[11px] text-muted-foreground">
                {locale === 'ar' ? 'المخزون والتوفر' : 'Stock & Availability'}
              </div>
              <div class="mt-1.5 flex items-center gap-2">
                <Badge variant={stockMeta.variant} class="text-xs">{stockMeta.label}</Badge>
                <span class="text-[11px] text-muted-foreground">
                  {stockKindLabel(item.offer.stock_kind, locale)}
                </span>
              </div>
              <div class="mt-1.5 text-[11px] text-muted-foreground">
                {locale === 'ar' ? 'الكمية المسموحة:' : 'Order limits:'}
                <span class="dash-nums font-mono text-foreground">
                  {formatNumber(item.offer.min_quantity, locale)} – {item.offer.max_quantity != null ? formatNumber(item.offer.max_quantity, locale) : '∞'}
                </span>
              </div>
            </div>

            <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3.5">
              <div class="text-[11px] text-muted-foreground">
                {locale === 'ar' ? 'المدة وطريقة التفعيل' : 'Duration & Activation'}
              </div>
              <div class="mt-1 text-sm font-semibold text-foreground">
                {formatDurationText(item.offer.duration_value, item.offer.duration_unit, locale)}
              </div>
              <div class="mt-1 flex flex-wrap gap-x-2 text-[11px] text-muted-foreground">
                <span>{activationLabel(item.offer.activation_mode, locale)}</span>
                <span>·</span>
                <span>{deliveryModeLabel(item.offer.delivery_mode, locale)}</span>
              </div>
            </div>

            <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-3.5">
              <div class="flex items-center gap-1 text-[11px] text-muted-foreground">
                <ShieldCheck size={12} />
                <span>{locale === 'ar' ? 'الضمان' : 'Warranty'}</span>
              </div>
              <div class="mt-1 text-sm font-semibold text-foreground">
                {#if item.offer.warranty_days != null}
                  {item.offer.warranty_days === 0
                    ? (locale === 'ar' ? 'بدون ضمان (0 يوم)' : 'No warranty (0 days)')
                    : (locale === 'ar' ? `${formatNumber(item.offer.warranty_days, locale)} يوم` : `${formatNumber(item.offer.warranty_days, locale)} days`)}
                {:else if item.offer.warranty_kind}
                  {item.offer.warranty_kind}
                {:else}
                  {locale === 'ar' ? 'غير محدد هيكلياً (راجع الوصف)' : 'Not structured (see description)'}
                {/if}
              </div>
              {#if item.offer.warranty_summary}
                <p class="m-0 mt-1 text-[11px] leading-relaxed text-muted-foreground" dir="auto">
                  {item.offer.warranty_summary}
                </p>
              {/if}
            </div>
          </div>
        </section>

        <!-- Section 2: Description & Commercial Notes -->
        <section class="grid gap-2.5">
          <h3 class="m-0 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            <PackageCheck size={12} />
            {locale === 'ar' ? 'وصف المورّد وشروط التفعيل' : 'Supplier Description & Requirements'}
          </h3>
          <div class="rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-4">
            {#if item.offer.description}
              <p class="m-0 whitespace-pre-wrap text-xs leading-relaxed text-foreground/90" dir="auto">
                {item.offer.description}
              </p>
            {:else}
              <p class="m-0 text-xs text-muted-foreground">
                {locale === 'ar' ? 'لم يرسل المورّد وصفاً إضافياً لهذا العرض.' : 'No description provided by the supplier for this offer.'}
              </p>
            {/if}

            {#if parsedRequirements && (Array.isArray(parsedRequirements) ? parsedRequirements.length > 0 : Object.keys(parsedRequirements as object).length > 0)}
              <div class="mt-3 border-t border-[var(--dash-hairline)] pt-3">
                <div class="mb-1.5 text-[11px] font-semibold text-foreground">
                  {locale === 'ar' ? 'متطلبات الشراء / المدخلات' : 'Purchase Requirements / Inputs'}
                </div>
                <pre class="m-0 overflow-x-auto rounded-lg bg-background/70 p-2.5 font-mono text-[11px] text-muted-foreground" dir="ltr">{JSON.stringify(parsedRequirements, null, 2)}</pre>
              </div>
            {/if}

            {#if parsedPromotions && (Array.isArray(parsedPromotions) ? parsedPromotions.length > 0 : Object.keys(parsedPromotions as object).length > 0)}
              <div class="mt-3 border-t border-[var(--dash-hairline)] pt-3">
                <div class="mb-1.5 text-[11px] font-semibold text-foreground">
                  {locale === 'ar' ? 'العروض الترويجية / شرائح الكميات' : 'Promotions / Bulk Pricing Tiers'}
                </div>
                <pre class="m-0 overflow-x-auto rounded-lg bg-background/70 p-2.5 font-mono text-[11px] text-muted-foreground" dir="ltr">{JSON.stringify(parsedPromotions, null, 2)}</pre>
              </div>
            {/if}
          </div>
        </section>

        <!-- Section 3: Supplier Source & Synchronization Metadata -->
        <section class="grid gap-2.5">
          <h3 class="m-0 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            <Clock size={12} />
            {locale === 'ar' ? 'مصدر المورّد وبيانات المزامنة' : 'Supplier Source & Sync Metadata'}
          </h3>
          <div class="grid grid-cols-1 gap-2 rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] p-4 text-xs sm:grid-cols-2">
            <div class="grid gap-0.5">
              <span class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'المورّد' : 'Supplier'}</span>
              <span class="font-medium text-foreground">{supplierInfo.name} ({item.supplier_kind})</span>
            </div>
            <div class="grid gap-0.5">
              <span class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'حساب المورّد' : 'Supplier Account'}</span>
              <span class="font-medium text-foreground">
                {item.supplier_account_label}
                {#if account?.api_key_hint}
                  <code class="ms-1 font-mono text-[10px] text-muted-foreground" dir="ltr">{account.api_key_hint}</code>
                {/if}
              </span>
            </div>
            <div class="grid gap-0.5">
              <span class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'التصنيف لدى المورّد' : 'Supplier Category Hint'}</span>
              <span class="font-mono text-[11px] text-foreground">{item.offer.category_hint ?? '—'}</span>
            </div>
            <div class="grid gap-0.5">
              <span class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'معرّف العرض الداخلي' : 'Internal Offer ID'}</span>
              <span class="font-mono text-[11px] text-muted-foreground" dir="ltr">{item.offer.id}</span>
            </div>
            <div class="grid gap-0.5">
              <span class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'أول رصد' : 'First Observed'}</span>
              <span class="dash-nums text-foreground">{formatFullDate(item.offer.first_seen_at, locale)}</span>
            </div>
            <div class="grid gap-0.5">
              <span class="text-[11px] text-muted-foreground">{locale === 'ar' ? 'آخر تحديث من المورّد' : 'Last Updated'}</span>
              <span class="dash-nums text-foreground">{formatFullDate(item.offer.last_seen_at, locale)}</span>
            </div>
          </div>
        </section>

        <!-- Section 4: Expandable Technical Fields (Normalized & Raw JSON) -->
        <details class="group rounded-xl border border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)]">
          <summary class="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-xs font-medium text-foreground select-none">
            <span>
              {locale === 'ar'
                ? 'الحقول التقنية: البيانات الموحّدة والخام (للمراجعة الهندسية)'
                : 'Technical Details: Normalized & Raw Supplier Payload'}
            </span>
            <ChevronDown size={14} class="text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div class="grid gap-3 border-t border-[var(--dash-hairline)] p-4">
            <div class="grid gap-1">
              <span class="text-[11px] font-medium text-muted-foreground">
                {locale === 'ar' ? 'الحقول الموحّدة' : 'Normalized Offer Record'}
              </span>
              <pre class="m-0 max-h-56 overflow-auto rounded-lg bg-background/80 p-3 font-mono text-[10.5px] leading-relaxed text-muted-foreground" dir="ltr">{JSON.stringify(
                {
                  external_product_id: item.offer.external_product_id,
                  wholesale_cost: item.offer.wholesale_cost,
                  wholesale_currency: item.offer.wholesale_currency,
                  reference_retail_price: item.offer.reference_retail_price,
                  price_per: item.offer.price_per,
                  stock_kind: item.offer.stock_kind,
                  stock_quantity: item.offer.stock_quantity,
                  is_available: item.offer.is_available,
                  duration_value: item.offer.duration_value,
                  duration_unit: item.offer.duration_unit,
                  activation_mode: item.offer.activation_mode,
                  delivery_mode: item.offer.delivery_mode,
                  warranty_days: item.offer.warranty_days,
                  warranty_kind: item.offer.warranty_kind,
                  product_classification: item.offer.product_classification,
                  suggested_brand_slug: item.suggested_brand_slug,
                },
                null,
                2,
              )}</pre>
            </div>
            {#if parsedRawMetadata}
              <div class="grid gap-1">
                <span class="text-[11px] font-medium text-muted-foreground">
                  {locale === 'ar' ? 'البيانات الخام من المورّد' : 'Raw Supplier Object'}
                </span>
                <pre class="m-0 max-h-64 overflow-auto rounded-lg bg-background/80 p-3 font-mono text-[10.5px] leading-relaxed text-muted-foreground" dir="ltr">{JSON.stringify(parsedRawMetadata, null, 2)}</pre>
              </div>
            {/if}
          </div>
        </details>
      </div>

      <!-- Sticky Footer Actions -->
      <div class="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--dash-hairline)] bg-[var(--dash-surface-elevated)] px-5 py-3.5">
        <Button variant="outline" size="sm" onclick={handleCompare}>
          <GitCompareArrows size={13} />
          <span>{locale === 'ar' ? 'مقارنة مع الموردين الآخرين' : 'Compare Across Suppliers'}</span>
        </Button>

        <div class="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onclick={() => {
              open = false;
              void goto(`/commerce/suppliers/${encodeURIComponent(item.supplier_kind)}?account=${encodeURIComponent(item.offer.supplier_account_id)}`);
            }}
          >
            <span>{locale === 'ar' ? 'فتح مساحة المورّد' : 'Supplier Workspace'}</span>
            <ArrowUpRight size={13} class="rtl:-scale-x-100" />
          </Button>
          {#if !item.offer.is_excluded}
            <Button size="sm" onclick={handleCurate}>
              <Layers size={13} />
              <span>{locale === 'ar' ? 'تحويل لمنتج مولفيرس' : 'Curate into Mulverse Product'}</span>
            </Button>
          {/if}
        </div>
      </div>
    {/if}
  </SheetContent>
</Sheet>
