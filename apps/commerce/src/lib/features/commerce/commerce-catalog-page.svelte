<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { getContext } from 'svelte';
  import { createQuery, useQueryClient } from '@tanstack/svelte-query';
  import {
    AlertTriangle,
    ArrowUpDown,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Crown,
    Download,
    Edit3,
    Eye,
    EyeOff,
    Link2,
    Lock,
    Plus,
    RefreshCw,
    Search,
    Sparkles,
    Trash2,
    Unlink,
    X,
  } from '@lucide/svelte';
  import { brandAssets } from '@mulverse/catalog/brands';
  import type {
    ActivationMode,
    CanonicalPackageRecord,
    CanonicalProductRecord,
    DurationUnit,
    FieldProvenance,
    FieldSourcePolicy,
    MapOfferMode,
    OfferClassification,
    OfferMappingSuggestionsDto,
    PackageAttributeDto,
    PackageSupplierLinkRole,
    ProductSourceModel,
    StockKind,
    SupplierOfferAdminDto,
  } from '#lib/commerce-sdk/index.js';
  import { Badge } from '@mulverse/ui/components/ui/badge';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/ui/card';
  import { Input } from '@mulverse/ui/components/ui/input';
  import { Label } from '@mulverse/ui/components/ui/label';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/ui/sheet';
  import { Switch } from '@mulverse/ui/components/ui/switch';
  import { Tabs, TabsContent, TabsList, TabsTrigger } from '@mulverse/ui/components/ui/tabs';
  import { Textarea } from '@mulverse/ui/components/ui/textarea';
  import { DASHBOARD_CONTEXT, type DashboardContext } from '#lib/core/dashboard-context.js';
  import {
    brandRegistryQueryOptions,
    commerceOffersQueryOptions,
    commerceOverviewQueryOptions,
    fetchOfferMappingSuggestions,
    isCommerceForbidden,
    runAttachSupplierOffer,
    runCreatePackage,
    runCreateProduct,
    runDeletePackage,
    runDeleteProduct,
    runDetachSupplierLink,
    runImportStorefrontCatalog,
    runMapOfferToCatalog,
    runSyncPackageFields,
    runUpdatePackage,
    runUpdateProduct,
    runUpdateSupplierLink,
    supplierAccountsQueryOptions,
    workspaceCatalogQueryOptions,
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
    fieldPolicyLabel,
    formatDurationText,
    formatNumber,
    formatPriceAmount,
    formatShortDate,
    formatStockSummary,
    getSupplierIdentity,
    linkRoleLabel,
    slugifyInput,
    sourceModelLabel,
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
  let activeSubTab = $state<'workspace' | 'explorer'>('workspace');
  let workspaceSearch = $state('');
  let workspaceCategoryFilter = $state('');
  let workspaceSourceFilter = $state<ProductSourceModel | ''>('');
  let workspacePage = $state(1);
  let workspacePageSize = $state(12);
  let expandedProvenancePkgId = $state('');
  let importingStorefront = $state(false);
  let syncingPackageId = $state('');

  // Explorer filters (filtered & paginated client-side over synced snapshot for responsiveness)
  let searchFilter = $state('');
  let debouncedSearch = $state('');
  let accountFilter = $state('');
  let classificationFilter = $state<OfferClassification | ''>('');
  let includeExcluded = $state(true);
  let compareBrandSlug = $state<string>('');
  let explorerPage = $state(1);
  let explorerPageSize = $state(25);

  $effect(() => {
    const value = searchFilter;
    const timer = setTimeout(() => {
      debouncedSearch = value;
    }, 150);
    return () => clearTimeout(timer);
  });

  const overviewQuery = createQuery(() => commerceOverviewQueryOptions());
  const brandsQuery = createQuery(() => brandRegistryQueryOptions());
  const accountsQuery = createQuery(() => supplierAccountsQueryOptions());
  const workspaceQuery = createQuery(() => workspaceCatalogQueryOptions(displayCurrency));
  const offersQuery = createQuery(() =>
    commerceOffersQueryOptions({
      includeExcluded: true,
      limit: 5000,
    }),
  );

  const overview = $derived(overviewQuery.data);
  const brands = $derived(brandsQuery.data?.brands ?? []);
  const categories = $derived(brandsQuery.data?.categories ?? []);
  const accounts = $derived(accountsQuery.data ?? []);
  const workspace = $derived(workspaceQuery.data ?? []);
  const offers = $derived(offersQuery.data ?? []);

  const filteredWorkspace = $derived.by(() => {
    const q = workspaceSearch.trim().toLowerCase();
    return workspace.filter((item) => {
      if (workspaceCategoryFilter && item.product.category_id !== workspaceCategoryFilter) {
        return false;
      }
      if (workspaceSourceFilter && item.product.source_model !== workspaceSourceFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.product.name_en} ${item.product.name_ar} ${item.product.slug} ${(item.product.aliases ?? []).join(' ')} ${item.product.category_id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  const workspaceTotalPages = $derived(
    Math.max(1, Math.ceil(filteredWorkspace.length / workspacePageSize)),
  );
  const pagedWorkspace = $derived(
    filteredWorkspace.slice(
      (workspacePage - 1) * workspacePageSize,
      workspacePage * workspacePageSize,
    ),
  );

  $effect(() => {
    workspaceSearch;
    workspaceCategoryFilter;
    workspaceSourceFilter;
    workspacePageSize;
    workspacePage = 1;
  });

  function describeProvenance(prov: FieldProvenance | undefined): string {
    if (!prov) return locale === 'ar' ? 'إدارة مالفيرس' : 'Mulverse Managed';
    let sourceLabel = locale === 'ar' ? 'إدارة مالفيرس' : 'Mulverse Admin';
    if (prov.source_supplier_account_id) {
      const acc = accounts.find((a) => a.id === prov.source_supplier_account_id);
      if (acc) {
        sourceLabel = `${getSupplierIdentity(acc.supplier_kind).name} · ${acc.account_label}`;
      } else if (prov.source_supplier_kind) {
        sourceLabel = getSupplierIdentity(prov.source_supplier_kind).name;
      }
    }
    const ts = prov.last_synced_at ?? prov.locked_at;
    const when = ts ? ` · ${formatShortDate(ts, locale)}` : '';
    return `${sourceLabel} (${prov.sync_status})${when}`;
  }

  const filteredOffers = $derived.by(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return offers.filter((item) => {
      if (!includeExcluded && item.offer.is_excluded) return false;
      if (accountFilter && item.offer.supplier_account_id !== accountFilter) return false;
      if (classificationFilter && item.offer.product_classification !== classificationFilter) return false;
      if (q) {
        const hay = `${item.offer.name} ${item.offer.external_product_id} ${item.offer.description ?? ''} ${item.supplier_account_label} ${item.supplier_kind} ${item.suggested_brand_slug ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  const explorerTotalPages = $derived(Math.max(1, Math.ceil(filteredOffers.length / explorerPageSize)));
  const pagedExplorerOffers = $derived(
    filteredOffers.slice((explorerPage - 1) * explorerPageSize, explorerPage * explorerPageSize),
  );

  $effect(() => {
    debouncedSearch;
    accountFilter;
    classificationFilter;
    includeExcluded;
    explorerPageSize;
    explorerPage = 1;
  });

  let detailOffer = $state<SupplierOfferAdminDto | null>(null);
  let detailOpen = $state(false);
  let consumedCurateParam = $state('');

  $effect(() => {
    const curateId = page.url.searchParams.get('curate') ?? '';
    if (!curateId || curateId === consumedCurateParam || offers.length === 0) return;
    const match = offers.find((o) => o.offer.id === curateId);
    if (match) {
      consumedCurateParam = curateId;
      void openMapOfferSheet(match);
    }
  });

  const accessDenied = $derived(
    isCommerceForbidden(overviewQuery.error) || isCommerceForbidden(workspaceQuery.error),
  );

  const comparisonOffers = $derived.by(() => {
    const target = compareBrandSlug.trim().toLowerCase();
    const list = target
      ? offers.filter(
          (o) =>
            o.suggested_brand_slug === target
            || o.offer.name.toLowerCase().includes(target),
        )
      : [];
    return [...list].sort(
      (a, b) => Number(a.offer.wholesale_cost) - Number(b.offer.wholesale_cost),
    );
  });

  // Product Form Sheet state
  let productSheetOpen = $state(false);
  let editingProduct = $state<CanonicalProductRecord | null>(null);
  let prodSlug = $state('');
  let prodBrandSlug = $state('');
  let prodCategoryId = $state('ai');
  let prodClassification = $state<OfferClassification>('standard_digital');
  let prodSourceModel = $state<ProductSourceModel>('hybrid');
  let prodAliases = $state('');
  let prodImageUrl = $state('');
  let prodNameAr = $state('');
  let prodNameEn = $state('');
  let prodDescAr = $state('');
  let prodDescEn = $state('');
  let prodStatus = $state<'ready' | 'draft' | 'archived'>('ready');
  let prodVisible = $state(true);
  let prodFeatured = $state(false);
  let prodOrder = $state('100');
  let prodFieldPolicies = $state<Record<string, FieldSourcePolicy>>({});
  let savingProduct = $state(false);

  const PRODUCT_POLICY_FIELDS: Array<{ key: string; en: string; ar: string }> = [
    { key: 'name_ar', en: 'Arabic Name', ar: 'الاسم العربي' },
    { key: 'name_en', en: 'English Name', ar: 'الاسم الإنجليزي' },
    { key: 'description_ar', en: 'Arabic Description', ar: 'الوصف العربي' },
    { key: 'description_en', en: 'English Description', ar: 'الوصف الإنجليزي' },
  ];

  // Package Form Sheet state
  let packageSheetOpen = $state(false);
  let editingPackage = $state<CanonicalPackageRecord | null>(null);
  let pkgProductId = $state('');
  let pkgSlug = $state('');
  let pkgNameAr = $state('');
  let pkgNameEn = $state('');
  let pkgDescAr = $state('');
  let pkgDescEn = $state('');
  let pkgDurVal = $state('');
  let pkgDurUnit = $state<DurationUnit | ''>('');
  let pkgWarrantyKind = $state('full');
  let pkgWarrantyDays = $state('30');
  let pkgWarrantyLabelAr = $state('');
  let pkgWarrantyLabelEn = $state('');
  let pkgActivation = $state<ActivationMode>('account');
  let pkgSourceModel = $state<ProductSourceModel | ''>('');
  let pkgAccountType = $state('');
  let pkgDeliveryMode = $state('');
  let pkgReliabilityAr = $state('');
  let pkgReliabilityEn = $state('');
  let pkgManualStockKind = $state<StockKind | ''>('');
  let pkgManualStockQty = $state('');
  let pkgMinQty = $state('1');
  let pkgMaxQty = $state('');
  let pkgAttributes = $state<PackageAttributeDto[]>([]);
  let pkgFieldPolicies = $state<Record<string, FieldSourcePolicy>>({});
  let pkgLockEdited = $state(true);
  let pkgCreditAmount = $state('');
  let pkgCreditCurrency = $state('');
  let pkgStatus = $state<'ready' | 'draft' | 'archived'>('ready');
  let pkgVisible = $state(true);
  let pkgFeatured = $state(false);
  let pkgOrder = $state('100');
  let savingPackage = $state(false);

  const PACKAGE_POLICY_FIELDS: Array<{ key: string; en: string; ar: string }> = [
    { key: 'description_en', en: 'English Description', ar: 'الوصف الإنجليزي' },
    { key: 'duration', en: 'Duration', ar: 'المدة' },
    { key: 'warranty', en: 'Warranty', ar: 'الضمان' },
    { key: 'activation_mode', en: 'Activation Mode', ar: 'طريقة التفعيل' },
    { key: 'delivery_mode', en: 'Delivery Mode', ar: 'طريقة التسليم' },
    { key: 'quantity', en: 'Min / Max Qty', ar: 'حدود الكمية' },
    { key: 'stock', en: 'Stock & Availability', ar: 'المخزون والتوفر' },
    { key: 'price', en: 'Selling Price', ar: 'سعر البيع' },
  ];

  // Reviewed Offer Mapping Sheet (Duplicate-safe: link to existing Mulverse product or create new)
  let mapSheetOpen = $state(false);
  let mapOffer = $state<SupplierOfferAdminDto | null>(null);
  let mapSuggestions = $state<OfferMappingSuggestionsDto | null>(null);
  let mapLoading = $state(false);
  let mapMode = $state<MapOfferMode>('link_existing');
  let mapExistingProductId = $state('');
  let mapExistingPackageId = $state('');
  let mapRole = $state<PackageSupplierLinkRole>('primary');
  let mapPriority = $state('0');
  let mapNotes = $state('');
  let mapNewProdSlug = $state('');
  let mapNewProdBrandSlug = $state('');
  let mapNewProdCat = $state('ai');
  let mapNewProdNameAr = $state('');
  let mapNewProdNameEn = $state('');
  let mapNewPkgSlug = $state('');
  let mapNewPkgNameAr = $state('');
  let mapNewPkgNameEn = $state('');
  let mapNewPkgDurVal = $state('');
  let mapNewPkgDurUnit = $state<DurationUnit | ''>('');
  let mapNewPkgActivation = $state<ActivationMode>('account');
  let savingMap = $state(false);

  const selectedMapProduct = $derived(
    workspace.find((w) => w.product.id === mapExistingProductId) ?? null,
  );

  // Attach Offer Sheet state
  let attachSheetOpen = $state(false);
  let attachTargetProduct = $state<CanonicalProductRecord | null>(null);
  let attachTargetPackage = $state<CanonicalPackageRecord | null>(null);
  let attachOfferId = $state('');
  let attachRole = $state<PackageSupplierLinkRole>('primary');
  let attachPriority = $state('0');
  let attachNotes = $state('');
  let savingAttach = $state(false);

  const compatibleOffersForAttach = $derived.by(() => {
    if (!attachTargetProduct || !attachTargetPackage) return [];
    const targetIsProxy = attachTargetProduct.product_classification === 'api_proxy_service';
    return offers
      .filter((item) => !item.offer.is_excluded)
      .filter((item) => {
        const offerIsProxy = item.offer.product_classification === 'api_proxy_service';
        return offerIsProxy === targetIsProxy;
      })
      .sort((a, b) => Number(a.offer.wholesale_cost) - Number(b.offer.wholesale_cost));
  });

  function openCreateProduct(prefill?: SupplierOfferAdminDto): void {
    editingProduct = null;
    if (prefill) {
      const matchedBrand = brands.find((b) => b.slug === prefill.suggested_brand_slug);
      prodBrandSlug = matchedBrand?.slug ?? '';
      prodCategoryId =
        matchedBrand?.category_id
        ?? (prefill.offer.product_classification === 'api_proxy_service' ? 'api' : 'ai');
      prodClassification = prefill.offer.product_classification;
      prodSourceModel = 'supplier_backed';
      prodAliases = '';
      prodImageUrl = '';
      prodNameEn = matchedBrand?.name_en ?? prefill.offer.name;
      prodNameAr = matchedBrand?.name_ar ?? prefill.offer.name;
      prodSlug = slugifyInput(matchedBrand?.slug ?? prefill.offer.name);
      prodDescEn = prefill.offer.description ?? '';
      prodDescAr = prefill.offer.description ?? '';
    } else {
      prodBrandSlug = '';
      prodCategoryId = 'ai';
      prodClassification = 'standard_digital';
      prodSourceModel = 'hybrid';
      prodAliases = '';
      prodImageUrl = '';
      prodNameAr = '';
      prodNameEn = '';
      prodSlug = '';
      prodDescAr = '';
      prodDescEn = '';
    }
    prodStatus = 'ready';
    prodVisible = true;
    prodFeatured = false;
    prodOrder = '100';
    prodFieldPolicies = {};
    productSheetOpen = true;
  }

  function openEditProduct(p: CanonicalProductRecord): void {
    editingProduct = p;
    prodSlug = p.slug;
    prodBrandSlug = p.brand_slug ?? '';
    prodCategoryId = p.category_id;
    prodClassification = p.product_classification;
    prodSourceModel = p.source_model ?? 'hybrid';
    prodAliases = (p.aliases ?? []).join(', ');
    prodImageUrl = p.image_url ?? '';
    prodNameAr = p.name_ar;
    prodNameEn = p.name_en;
    prodDescAr = p.description_ar;
    prodDescEn = p.description_en;
    prodStatus = (p.status as 'ready' | 'draft' | 'archived') || 'ready';
    prodVisible = p.is_visible;
    prodFeatured = p.featured;
    prodOrder = String(p.display_order);
    prodFieldPolicies = { ...(p.field_policies ?? {}) };
    productSheetOpen = true;
  }

  async function handleImportStorefront(): Promise<void> {
    const ok = window.confirm(
      locale === 'ar'
        ? `تأكيد استيراد أو استعادة أي منتجات ناقصة من كتالوج المتجر (${brandAssets.length} منتج)؟`
        : `Confirm importing or restoring any missing products from the Storefront catalog (${brandAssets.length} products)?`,
    );
    if (!ok) return;
    importingStorefront = true;
    try {
      const res = await runImportStorefrontCatalog(queryClient);
      dashboard.notify(
        locale === 'ar'
          ? `تم استيراد ${formatNumber(res.imported_count, locale)} منتجاً جديداً وتخطي ${formatNumber(res.skipped_existing_count, locale)} منتجاً موجوداً (من أصل ${formatNumber(res.total_storefront_products, locale)}).`
          : `Imported ${res.imported_count} storefront products (${res.skipped_existing_count} already existed out of ${res.total_storefront_products}).`,
      );
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذّر استيراد كتالوج المتجر' : 'Storefront import failed'),
        'error',
      );
    } finally {
      importingStorefront = false;
    }
  }

  async function openMapOfferSheet(item: SupplierOfferAdminDto): Promise<void> {
    mapOffer = item;
    mapSuggestions = null;
    mapLoading = true;
    mapRole = 'primary';
    mapPriority = '0';
    mapNotes = '';
    mapExistingProductId = '';
    mapExistingPackageId = '';

    const matchedBrand = brands.find((b) => b.slug === item.suggested_brand_slug);
    mapNewProdBrandSlug = matchedBrand?.slug ?? '';
    mapNewProdCat =
      matchedBrand?.category_id
      ?? (item.offer.product_classification === 'api_proxy_service' ? 'api' : 'ai');
    mapNewProdNameEn = matchedBrand?.name_en ?? item.offer.name;
    mapNewProdNameAr = matchedBrand?.name_ar ?? item.offer.name;
    mapNewProdSlug = slugifyInput(matchedBrand?.slug ?? item.offer.name);

    const durLabel = item.offer.duration_value && item.offer.duration_unit
      ? `${item.offer.duration_value}-${item.offer.duration_unit}`
      : 'plan';
    mapNewPkgSlug = slugifyInput(`${item.offer.name}-${durLabel}`).slice(0, 64) || 'standard-plan';
    mapNewPkgNameEn = item.offer.name;
    mapNewPkgNameAr = item.offer.name;
    mapNewPkgDurVal = item.offer.duration_value ? String(item.offer.duration_value) : '';
    mapNewPkgDurUnit = item.offer.duration_unit ?? '';
    mapNewPkgActivation = item.offer.activation_mode ?? 'account';
    mapMode = workspace.length > 0 ? 'link_existing' : 'create_product';
    mapSheetOpen = true;

    try {
      const suggestions = await fetchOfferMappingSuggestions(item.offer.id);
      mapSuggestions = suggestions;
      if (suggestions.candidates.length > 0) {
        mapMode = 'link_existing';
        mapExistingProductId = suggestions.candidates[0].product_id;
        mapExistingPackageId = suggestions.candidates[0].compatible_packages[0]?.id ?? '';
      } else if (workspace.length > 0) {
        mapMode = 'create_product';
      }
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذّر تحليل مطابقة المنتج' : 'Could not analyze offer matches'),
        'error',
      );
    } finally {
      mapLoading = false;
    }
  }

  async function submitMapOfferForm(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    if (!mapOffer) return;
    savingMap = true;
    const durVal = mapNewPkgDurVal.trim() ? Number(mapNewPkgDurVal) : null;
    const durUnit = mapNewPkgDurUnit ? (mapNewPkgDurUnit as DurationUnit) : null;
    const needsNewPkg = mapMode === 'create_product' || !mapExistingPackageId;
    try {
      const res = await runMapOfferToCatalog(queryClient, {
        supplier_offer_id: mapOffer.offer.id,
        mode: mapMode,
        existing_product_id: mapMode === 'link_existing' ? mapExistingProductId || null : null,
        existing_package_id: mapMode === 'link_existing' ? mapExistingPackageId || null : null,
        new_product: mapMode === 'create_product'
          ? {
              slug: mapNewProdSlug.trim(),
              brand_slug: mapNewProdBrandSlug || null,
              category_id: mapNewProdCat,
              product_classification: mapOffer.offer.product_classification,
              source_model: 'supplier_backed',
              name_ar: mapNewProdNameAr.trim(),
              name_en: mapNewProdNameEn.trim(),
              description_ar: mapOffer.offer.description?.trim() || mapNewProdNameAr.trim(),
              description_en: mapOffer.offer.description?.trim() || mapNewProdNameEn.trim(),
              status: 'ready',
              is_visible: true,
              featured: false,
              display_order: 100,
            }
          : null,
        new_package: needsNewPkg
          ? {
              canonical_product_id: mapExistingProductId || '00000000-0000-0000-0000-000000000000',
              slug: mapNewPkgSlug.trim(),
              name_ar: mapNewPkgNameAr.trim(),
              name_en: mapNewPkgNameEn.trim(),
              description_ar: null,
              description_en: mapOffer.offer.description?.trim() || null,
              duration_value: durVal,
              duration_unit: durUnit,
              warranty_kind: mapOffer.offer.warranty_kind || (mapOffer.offer.warranty_days ? 'full' : 'none'),
              warranty_days: mapOffer.offer.warranty_days ?? null,
              warranty_label_ar: null,
              warranty_label_en: mapOffer.offer.warranty_summary ?? null,
              activation_mode: mapNewPkgActivation,
              source_model: 'supplier_backed',
              delivery_mode: mapOffer.offer.delivery_mode ?? null,
              min_quantity: mapOffer.offer.min_quantity || 1,
              max_quantity: mapOffer.offer.max_quantity ?? null,
              is_visible: true,
              status: 'ready',
              featured: false,
              display_order: 100,
            }
          : null,
        role: mapRole,
        priority: Number(mapPriority) || 0,
        notes: mapNotes.trim() || null,
      });
      mapSheetOpen = false;
      activeSubTab = 'workspace';
      dashboard.notify(
        locale === 'ar'
          ? `تم ربط العرض بمنتج "${res.product.name_ar}" ← باقة "${res.package.name_ar}".`
          : `Mapped offer to "${res.product.name_en}" -> "${res.package.name_en}".`,
      );
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذّر ربط العرض بالكتالوج' : 'Failed to map offer'),
        'error',
      );
    } finally {
      savingMap = false;
    }
  }

  async function handleSyncPackageFields(pkgId: string): Promise<void> {
    syncingPackageId = pkgId;
    try {
      const res = await runSyncPackageFields(queryClient, pkgId);
      dashboard.notify(
        locale === 'ar'
          ? `تمت مزامنة ${res.fields_updated} حقل من المورد مع حفظ ${res.fields_preserved_locked} حقل مقفل يدوياً.`
          : `Synced ${res.fields_updated} supplier-managed field(s); preserved ${res.fields_preserved_locked} manually locked field(s).`,
      );
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذّرت مزامنة حقول الباقة' : 'Package field sync failed'),
        'error',
      );
    } finally {
      syncingPackageId = '';
    }
  }

  function addPackageAttribute(): void {
    pkgAttributes = [
      ...pkgAttributes,
      { id: '', label_ar: '', label_en: '', value_ar: '', value_en: '' },
    ];
  }

  function removePackageAttribute(idx: number): void {
    pkgAttributes = pkgAttributes.filter((_, i) => i !== idx);
  }

  function handleBrandPickerChange(slug: string): void {
    prodBrandSlug = slug;
    const found = brands.find((b) => b.slug === slug);
    if (found && !editingProduct) {
      prodCategoryId = found.category_id;
      prodNameAr = prodNameAr || found.name_ar;
      prodNameEn = prodNameEn || found.name_en;
      prodSlug = prodSlug || found.slug;
      if (found.is_api_brand) prodClassification = 'api_proxy_service';
    }
  }

  async function submitProductForm(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    savingProduct = true;
    const parsedAliases = prodAliases
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanProdPolicies = Object.keys(prodFieldPolicies).length > 0 ? prodFieldPolicies : null;
    try {
      if (editingProduct) {
        await runUpdateProduct(queryClient, editingProduct.id, {
          brand_slug: prodBrandSlug || null,
          category_id: prodCategoryId,
          product_classification: prodClassification,
          source_model: prodSourceModel,
          aliases: parsedAliases,
          image_url: prodImageUrl.trim() || null,
          name_ar: prodNameAr.trim(),
          name_en: prodNameEn.trim(),
          description_ar: prodDescAr.trim(),
          description_en: prodDescEn.trim(),
          status: prodStatus,
          is_visible: prodVisible,
          featured: prodFeatured,
          display_order: Number(prodOrder) || 100,
          field_policies: cleanProdPolicies,
        });
        dashboard.notify(locale === 'ar' ? 'تم تحديث المنتج.' : 'Canonical product updated.');
      } else {
        await runCreateProduct(queryClient, {
          slug: prodSlug.trim(),
          brand_slug: prodBrandSlug || null,
          category_id: prodCategoryId,
          product_classification: prodClassification,
          source_model: prodSourceModel,
          aliases: parsedAliases,
          image_url: prodImageUrl.trim() || null,
          name_ar: prodNameAr.trim(),
          name_en: prodNameEn.trim(),
          description_ar: prodDescAr.trim(),
          description_en: prodDescEn.trim(),
          status: prodStatus,
          is_visible: prodVisible,
          featured: prodFeatured,
          display_order: Number(prodOrder) || 100,
          field_policies: cleanProdPolicies,
        });
        dashboard.notify(locale === 'ar' ? 'تم إنشاء المنتج المعتمد.' : 'Canonical product created.');
      }
      productSheetOpen = false;
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذّر حفظ المنتج' : 'Failed to save product'),
        'error',
      );
    } finally {
      savingProduct = false;
    }
  }

  function openCreatePackage(product: CanonicalProductRecord): void {
    editingPackage = null;
    pkgProductId = product.id;
    pkgSlug = '';
    pkgNameAr = '';
    pkgNameEn = '';
    pkgDescAr = '';
    pkgDescEn = '';
    pkgDurVal = '1';
    pkgDurUnit = 'month';
    pkgWarrantyKind = 'full';
    pkgWarrantyDays = '30';
    pkgWarrantyLabelAr = '';
    pkgWarrantyLabelEn = '';
    pkgActivation = product.product_classification === 'api_proxy_service' ? 'token_topup' : 'account';
    pkgSourceModel = '';
    pkgAccountType = '';
    pkgDeliveryMode = '';
    pkgReliabilityAr = '';
    pkgReliabilityEn = '';
    pkgManualStockKind = product.source_model === 'manual' ? 'on_demand' : '';
    pkgManualStockQty = '';
    pkgMinQty = '1';
    pkgMaxQty = '';
    pkgAttributes = [];
    pkgFieldPolicies = {};
    pkgLockEdited = false;
    pkgCreditAmount = '';
    pkgCreditCurrency = product.product_classification === 'api_proxy_service' ? 'USD' : '';
    pkgStatus = 'ready';
    pkgVisible = true;
    pkgFeatured = false;
    pkgOrder = '100';
    packageSheetOpen = true;
  }

  function openEditPackage(pkg: CanonicalPackageRecord): void {
    editingPackage = pkg;
    pkgProductId = pkg.canonical_product_id;
    pkgSlug = pkg.slug;
    pkgNameAr = pkg.name_ar;
    pkgNameEn = pkg.name_en;
    pkgDescAr = pkg.description_ar ?? '';
    pkgDescEn = pkg.description_en ?? '';
    pkgDurVal = pkg.duration_value ? String(pkg.duration_value) : '';
    pkgDurUnit = pkg.duration_unit ?? '';
    pkgWarrantyKind = pkg.warranty_kind;
    pkgWarrantyDays = pkg.warranty_days !== null && pkg.warranty_days !== undefined ? String(pkg.warranty_days) : '';
    pkgWarrantyLabelAr = pkg.warranty_label_ar ?? '';
    pkgWarrantyLabelEn = pkg.warranty_label_en ?? '';
    pkgActivation = pkg.activation_mode;
    pkgSourceModel = pkg.source_model ?? '';
    pkgAccountType = pkg.account_type ?? '';
    pkgDeliveryMode = pkg.delivery_mode ?? '';
    pkgReliabilityAr = pkg.reliability_note_ar ?? '';
    pkgReliabilityEn = pkg.reliability_note_en ?? '';
    pkgManualStockKind = pkg.manual_stock_kind ?? '';
    pkgManualStockQty = pkg.manual_stock_quantity !== null && pkg.manual_stock_quantity !== undefined ? String(pkg.manual_stock_quantity) : '';
    pkgMinQty = String(pkg.min_quantity ?? 1);
    pkgMaxQty = pkg.max_quantity !== null && pkg.max_quantity !== undefined ? String(pkg.max_quantity) : '';
    pkgAttributes = (pkg.attributes ?? []).map((a) => ({ ...a }));
    pkgFieldPolicies = { ...(pkg.field_policies ?? {}) };
    pkgLockEdited = true;
    pkgCreditAmount = pkg.credit_amount ?? '';
    pkgCreditCurrency = pkg.credit_currency ?? '';
    pkgStatus = (pkg.status as 'ready' | 'draft' | 'archived') || 'ready';
    pkgVisible = pkg.is_visible;
    pkgFeatured = pkg.featured;
    pkgOrder = String(pkg.display_order);
    packageSheetOpen = true;
  }

  async function submitPackageForm(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    savingPackage = true;
    const durationValue = pkgDurVal.trim() ? Number(pkgDurVal) : null;
    const durationUnit = pkgDurUnit ? (pkgDurUnit as DurationUnit) : null;
    const cleanAttributes = pkgAttributes
      .filter((a) => a.id.trim() && a.label_en.trim() && a.value_en.trim())
      .map((a) => ({
        id: a.id.trim(),
        label_ar: a.label_ar.trim() || a.label_en.trim(),
        label_en: a.label_en.trim(),
        value_ar: a.value_ar.trim() || a.value_en.trim(),
        value_en: a.value_en.trim(),
      }));
    const cleanPolicies = Object.keys(pkgFieldPolicies).length > 0 ? pkgFieldPolicies : null;
    try {
      if (editingPackage) {
        await runUpdatePackage(queryClient, editingPackage.id, {
          name_ar: pkgNameAr.trim(),
          name_en: pkgNameEn.trim(),
          description_ar: pkgDescAr.trim() || null,
          description_en: pkgDescEn.trim() || null,
          duration_value: durationValue,
          duration_unit: durationUnit,
          warranty_kind: pkgWarrantyKind,
          warranty_days: pkgWarrantyDays.trim() ? Number(pkgWarrantyDays) : null,
          warranty_label_ar: pkgWarrantyLabelAr.trim() || null,
          warranty_label_en: pkgWarrantyLabelEn.trim() || null,
          activation_mode: pkgActivation,
          source_model: pkgSourceModel || null,
          account_type: pkgAccountType.trim() || null,
          delivery_mode: pkgDeliveryMode.trim() || null,
          reliability_note_ar: pkgReliabilityAr.trim() || null,
          reliability_note_en: pkgReliabilityEn.trim() || null,
          manual_stock_kind: pkgManualStockKind || null,
          manual_stock_quantity: pkgManualStockQty.trim() ? Number(pkgManualStockQty) : null,
          min_quantity: Number(pkgMinQty) || 1,
          max_quantity: pkgMaxQty.trim() ? Number(pkgMaxQty) : null,
          attributes: cleanAttributes,
          field_policies: cleanPolicies,
          lock_edited_fields: pkgLockEdited,
          credit_amount: pkgCreditAmount.trim() || null,
          credit_currency: pkgCreditCurrency.trim() || null,
          status: pkgStatus,
          is_visible: pkgVisible,
          featured: pkgFeatured,
          display_order: Number(pkgOrder) || 100,
        });
        dashboard.notify(locale === 'ar' ? 'تم تحديث الباقة.' : 'Package updated.');
      } else {
        await runCreatePackage(queryClient, {
          canonical_product_id: pkgProductId,
          slug: pkgSlug.trim(),
          name_ar: pkgNameAr.trim(),
          name_en: pkgNameEn.trim(),
          description_ar: pkgDescAr.trim() || null,
          description_en: pkgDescEn.trim() || null,
          duration_value: durationValue,
          duration_unit: durationUnit,
          warranty_kind: pkgWarrantyKind,
          warranty_days: pkgWarrantyDays.trim() ? Number(pkgWarrantyDays) : null,
          warranty_label_ar: pkgWarrantyLabelAr.trim() || null,
          warranty_label_en: pkgWarrantyLabelEn.trim() || null,
          activation_mode: pkgActivation,
          source_model: pkgSourceModel || null,
          account_type: pkgAccountType.trim() || null,
          delivery_mode: pkgDeliveryMode.trim() || null,
          reliability_note_ar: pkgReliabilityAr.trim() || null,
          reliability_note_en: pkgReliabilityEn.trim() || null,
          manual_stock_kind: pkgManualStockKind || null,
          manual_stock_quantity: pkgManualStockQty.trim() ? Number(pkgManualStockQty) : null,
          min_quantity: Number(pkgMinQty) || 1,
          max_quantity: pkgMaxQty.trim() ? Number(pkgMaxQty) : null,
          attributes: cleanAttributes,
          field_policies: cleanPolicies,
          credit_amount: pkgCreditAmount.trim() || null,
          credit_currency: pkgCreditCurrency.trim() || null,
          status: pkgStatus,
          is_visible: pkgVisible,
          featured: pkgFeatured,
          display_order: Number(pkgOrder) || 100,
        });
        dashboard.notify(locale === 'ar' ? 'تمت إضافة الباقة.' : 'Package created.');
      }
      packageSheetOpen = false;
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذّر حفظ الباقة' : 'Failed to save package'),
        'error',
      );
    } finally {
      savingPackage = false;
    }
  }

  function openAttachSheet(product: CanonicalProductRecord, pkg: CanonicalPackageRecord): void {
    attachTargetProduct = product;
    attachTargetPackage = pkg;
    attachOfferId = '';
    attachRole = 'primary';
    attachPriority = '0';
    attachNotes = '';
    attachSheetOpen = true;
  }

  async function submitAttachForm(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    if (!attachTargetPackage || !attachOfferId) return;
    savingAttach = true;
    try {
      await runAttachSupplierOffer(queryClient, attachTargetPackage.id, {
        supplier_offer_id: attachOfferId,
        role: attachRole,
        priority: Number(attachPriority) || 0,
        is_active: true,
        notes: attachNotes.trim() || null,
      });
      attachSheetOpen = false;
      dashboard.notify(locale === 'ar' ? 'تم ربط عرض المورد بالباقة.' : 'Supplier offer linked.');
    } catch (err) {
      dashboard.notify(
        err instanceof Error ? err.message : (locale === 'ar' ? 'تعذّر ربط عرض المورد بسبب التوافق' : 'Compatibility validation rejected link'),
        'error',
      );
    } finally {
      savingAttach = false;
    }
  }

  async function toggleProductVisibility(p: CanonicalProductRecord): Promise<void> {
    try {
      await runUpdateProduct(queryClient, p.id, { is_visible: !p.is_visible });
    } catch (err) {
      dashboard.notify(err instanceof Error ? err.message : 'Failed', 'error');
    }
  }

  async function togglePackageVisibility(pkg: CanonicalPackageRecord): Promise<void> {
    try {
      await runUpdatePackage(queryClient, pkg.id, { is_visible: !pkg.is_visible });
    } catch (err) {
      dashboard.notify(err instanceof Error ? err.message : 'Failed', 'error');
    }
  }

  async function setLinkRole(linkId: string, role: PackageSupplierLinkRole): Promise<void> {
    try {
      const priority = role === 'primary' ? 0 : role === 'backup' ? 10 : 50;
      await runUpdateSupplierLink(queryClient, linkId, { role, priority, is_active: true });
      dashboard.notify(
        locale === 'ar'
          ? `تم تحديث دور المورد إلى: ${linkRoleLabel(role, locale)}.`
          : `Updated supplier role to ${linkRoleLabel(role, locale)}.`,
      );
    } catch (err) {
      dashboard.notify(err instanceof Error ? err.message : 'Failed', 'error');
    }
  }

  async function handleDetachLink(linkId: string): Promise<void> {
    const ok = window.confirm(
      locale === 'ar'
        ? 'هل أنت متأكد من فك ارتباط هذا العرض بالمورد؟'
        : 'Are you sure you want to unlink this supplier offer?',
    );
    if (!ok) return;
    try {
      await runDetachSupplierLink(queryClient, linkId);
      dashboard.notify(locale === 'ar' ? 'تم فك ارتباط المورد.' : 'Supplier offer unlinked.');
    } catch (err) {
      dashboard.notify(err instanceof Error ? err.message : 'Failed', 'error');
    }
  }

  async function handleDeleteProduct(id: string): Promise<void> {
    const ok = window.confirm(
      locale === 'ar'
        ? `هل أنت متأكد من حذف هذا المنتج وجميع باقاته؟ يمكنك استعادته لاحقًا من زر استيراد كتالوج المتجر (${brandAssets.length}).`
        : `Are you sure you want to delete this product and its packages? You can restore it later via Import Storefront (${brandAssets.length}).`,
    );
    if (!ok) return;
    try {
      await runDeleteProduct(queryClient, id);
      dashboard.notify(locale === 'ar' ? 'تم حذف المنتج.' : 'Product removed.');
    } catch (err) {
      dashboard.notify(err instanceof Error ? err.message : 'Failed', 'error');
    }
  }

  async function handleDeletePackage(id: string): Promise<void> {
    const ok = window.confirm(
      locale === 'ar'
        ? 'هل أنت متأكد من حذف هذه الباقة نهائيًا؟'
        : 'Are you sure you want to delete this package?',
    );
    if (!ok) return;
    try {
      await runDeletePackage(queryClient, id);
      dashboard.notify(locale === 'ar' ? 'تم حذف الباقة.' : 'Package removed.');
    } catch (err) {
      dashboard.notify(err instanceof Error ? err.message : 'Failed', 'error');
    }
  }

  function localizeWorkflowStatus(status: string): string {
    switch (status) {
      case 'ready':
        return locale === 'ar' ? 'جاهز للنشر' : 'Ready for Publish';
      case 'draft':
        return locale === 'ar' ? 'مسودة' : 'Draft';
      case 'archived':
        return locale === 'ar' ? 'مؤرشف' : 'Archived';
      default:
        return status;
    }
  }

  function refreshAll(): void {
    void Promise.all([workspaceQuery.refetch(), offersQuery.refetch(), overviewQuery.refetch()]);
  }
</script>

<section class="grid min-w-0 w-full gap-5">
  <CommerceSubnav
    activeTab="catalog"
    {overview}
    {accessDenied}
    title={tr(m.dashboard_commerce_catalog)}
    breadcrumbs={[
      { label: tr(m.dashboard_commerce_console), href: '/' },
      { label: tr(m.dashboard_commerce_catalog) },
    ]}
    onRefresh={refreshAll}
    refreshing={workspaceQuery.isFetching || offersQuery.isFetching}
  />

  <div class="flex min-w-0 flex-wrap items-center justify-between gap-3">
    <Tabs bind:value={activeSubTab} class="min-w-0 max-w-full">
      <TabsList class="flex h-auto max-w-full flex-wrap">
        <TabsTrigger value="workspace">
          {tr(m.commerce_canonical_workspace)} ({formatNumber(workspace.length, locale)})
        </TabsTrigger>
        <TabsTrigger value="explorer">
          {tr(m.commerce_offers_explorer)} ({formatNumber(offers.length, locale)})
        </TabsTrigger>
      </TabsList>
    </Tabs>

    <div class="flex flex-wrap items-center gap-2">
      <div class="flex items-center gap-1.5 rounded-lg border border-border/70 bg-card px-2.5 py-1 text-xs">
        <span class="text-muted-foreground">{locale === 'ar' ? 'عملة العرض' : 'Display Currency'}:</span>
        <select
          aria-label={locale === 'ar' ? 'عملة العرض' : 'Display currency'}
          class="bg-transparent font-mono font-semibold text-foreground outline-none"
          bind:value={displayCurrency}
        >
          <option value="YER">YER</option>
          <option value="USD">USD</option>
          <option value="SAR">SAR</option>
        </select>
      </div>
      <Button
        size="sm"
        variant="outline"
        onclick={handleImportStorefront}
        disabled={accessDenied || importingStorefront}
      >
        <Download size={14} />
        {importingStorefront
          ? (locale === 'ar' ? 'جارٍ الاستيراد...' : 'Importing...')
          : (locale === 'ar' ? `استيراد / استعادة كتالوج المتجر (${brandAssets.length})` : `Import / Restore Storefront (${brandAssets.length})`)}
      </Button>
      <Button size="sm" onclick={() => openCreateProduct()} disabled={accessDenied}>
        <Plus size={14} />
        {tr(m.commerce_create_product)}
      </Button>
    </div>
  </div>

  {#if activeSubTab === 'workspace'}
    {#if workspaceQuery.isLoading}
      <MulverseLoader
        variant="section"
        size="sm"
        label={locale === 'ar' ? 'جارٍ تحميل كتالوج منتجات مالفيرس...' : 'Loading Mulverse workspace catalog...'}
      />
    {:else if workspaceQuery.isError && !accessDenied}
      <Card class="min-w-0 border-destructive/40 bg-destructive/5">
        <CardContent class="flex flex-col items-center gap-2.5 py-10 text-center text-xs">
          <AlertTriangle size={18} class="text-destructive" />
          <p class="m-0 font-medium text-foreground">
            {locale === 'ar' ? 'تعذّر تحميل مساحة عمل الكتالوج.' : 'Failed to load workspace catalog.'}
          </p>
          <Button size="xs" variant="outline" onclick={refreshAll}>
            {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
          </Button>
        </CardContent>
      </Card>
    {:else if workspace.length === 0}
      <Card class="min-w-0">
        <CardContent class="flex flex-col items-center gap-2 py-14 text-center">
          <p class="m-0 text-sm font-medium text-foreground">
            {locale === 'ar' ? 'لا توجد منتجات مالفيرس بعد.' : 'No Mulverse products created yet.'}
          </p>
          <p class="m-0 max-w-md text-xs text-muted-foreground">
            {locale === 'ar'
              ? 'أنشئ منتج مالفيرس وربطه بعروض الموردين (مورّد أساسي ومورّد احتياطي)، أو افتح دليل الموردين لاختيار عرض وتحويله مباشرة.'
              : 'Create a Mulverse product and attach primary/backup supplier offers, or open a Supplier Workspace to curate any offer directly.'}
          </p>
          <div class="mt-2 flex flex-wrap justify-center gap-2">
            <Button
              size="sm"
              variant="default"
              onclick={handleImportStorefront}
              disabled={accessDenied || importingStorefront}
            >
              <Download size={14} />
              {locale === 'ar' ? `استيراد / استعادة منتجات المتجر الحالية (${brandAssets.length})` : `Import / Restore Storefront Catalog (${brandAssets.length})`}
            </Button>
            <Button size="sm" variant="outline" onclick={() => (activeSubTab = 'explorer')}>
              {tr(m.commerce_offers_explorer)}
            </Button>
            <Button size="sm" variant="outline" onclick={() => openCreateProduct()} disabled={accessDenied}>
              <Plus size={14} />
              {tr(m.commerce_create_product)}
            </Button>
          </div>
        </CardContent>
      </Card>
    {:else}
      <Card class="min-w-0">
        <CardContent class="flex flex-wrap items-center gap-3 p-3.5">
          <div class="relative min-w-0 w-full sm:min-w-[220px] sm:flex-1">
            <Search size={14} class="pointer-events-none absolute start-3 top-2.5 text-muted-foreground" />
            <Input
              class="ps-8 text-xs"
              aria-label={locale === 'ar' ? 'بحث في منتجات مالفيرس' : 'Search Mulverse catalog'}
              placeholder={locale === 'ar' ? 'ابحث باسم المنتج أو المعرف أو الاسم البديل...' : 'Search product name, slug, or alias...'}
              bind:value={workspaceSearch}
            />
          </div>
          <select
            aria-label={locale === 'ar' ? 'تصفية حسب الفئة' : 'Filter by category'}
            class="h-9 min-w-0 w-full rounded-md border border-input bg-background px-2.5 text-xs sm:w-auto"
            bind:value={workspaceCategoryFilter}
          >
            <option value="">{locale === 'ar' ? 'كل الفئات' : 'All Categories'}</option>
            {#each categories as c (c.id)}
              <option value={c.id}>{locale === 'ar' ? c.name_ar : c.name_en}</option>
            {/each}
          </select>
          <select
            aria-label={locale === 'ar' ? 'تصفية حسب نموذج المصدر' : 'Filter by source model'}
            class="h-9 min-w-0 w-full rounded-md border border-input bg-background px-2.5 text-xs sm:w-auto"
            bind:value={workspaceSourceFilter}
          >
            <option value="">{locale === 'ar' ? 'كل النماذج' : 'All Source Models'}</option>
            <option value="manual">{sourceModelLabel('manual', locale)}</option>
            <option value="supplier_backed">{sourceModelLabel('supplier_backed', locale)}</option>
            <option value="hybrid">{sourceModelLabel('hybrid', locale)}</option>
          </select>
          <select
            aria-label={locale === 'ar' ? 'عدد المنتجات في الصفحة' : 'Products per page'}
            class="h-9 min-w-0 rounded-md border border-input bg-background px-2 text-xs"
            bind:value={workspacePageSize}
          >
            <option value={12}>{locale === 'ar' ? '12 / صفحة' : '12 / page'}</option>
            <option value={24}>{locale === 'ar' ? '24 / صفحة' : '24 / page'}</option>
            <option value={64}>{locale === 'ar' ? '64 / صفحة' : '64 / page'}</option>
          </select>
          <span class="dash-nums text-xs text-muted-foreground">
            {locale === 'ar'
              ? `${formatNumber(filteredWorkspace.length, locale)} من ${formatNumber(workspace.length, locale)}`
              : `${formatNumber(filteredWorkspace.length, locale)} of ${formatNumber(workspace.length, locale)}`}
          </span>
        </CardContent>
      </Card>

      <div class="grid min-w-0 gap-4">
        {#each pagedWorkspace as item (item.product.id)}
          {@const product = item.product}
          <Card class={`min-w-0 ${product.is_visible ? '' : 'opacity-75'}`}>
            <CardHeader class="flex flex-row flex-wrap items-start justify-between gap-3 border-b border-border/60 px-5 py-4">
              <div class="flex min-w-0 items-start gap-3">
                <BrandMark slug={product.brand_slug ?? product.slug} label={product.name_en} {darkTheme} />
                <div class="grid min-w-0 gap-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <CardTitle class="text-base font-semibold">
                      {locale === 'ar' ? product.name_ar : product.name_en}
                    </CardTitle>
                    <Badge variant="outline" class="font-mono text-[11px]">{product.slug}</Badge>
                    <Badge variant="secondary" class="text-[11px]">{product.category_id}</Badge>
                    <Badge variant="info" class="text-[11px]">
                      {sourceModelLabel(product.source_model, locale)}
                    </Badge>
                    <Badge variant={classificationBadgeVariant(product.product_classification)} class="text-[11px]">
                      {classificationLabel(product.product_classification, locale)}
                    </Badge>
                    <Badge variant={product.status === 'ready' ? 'success' : 'secondary'} class="text-[11px]">
                      {localizeWorkflowStatus(product.status)}
                    </Badge>
                  </div>
                  <p class="m-0 text-xs text-muted-foreground">
                    {locale === 'ar' ? product.description_ar : product.description_en}
                  </p>
                  {#if product.aliases && product.aliases.length > 0}
                    <div class="flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground">
                      <span>{locale === 'ar' ? 'المعرفات البديلة:' : 'Aliases:'}</span>
                      {#each product.aliases as alias (alias)}
                        <span class="rounded border border-border/60 px-1.5 py-0.5 font-mono">{alias}</span>
                      {/each}
                    </div>
                  {/if}
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-1.5">
                <Button size="xs" variant="outline" onclick={() => toggleProductVisibility(product)}>
                  {#if product.is_visible}<Eye size={12} />{:else}<EyeOff size={12} />{/if}
                  {product.is_visible ? (locale === 'ar' ? 'مرئي' : 'Visible') : (locale === 'ar' ? 'مخفي' : 'Hidden')}
                </Button>
                <Button size="xs" variant="outline" aria-label={locale === 'ar' ? 'تعديل منتج مالفيرس' : 'Edit product'} onclick={() => openEditProduct(product)}>
                  <Edit3 size={12} />
                </Button>
                <Button size="xs" onclick={() => openCreatePackage(product)}>
                  <Plus size={12} />
                  {tr(m.commerce_create_package)}
                </Button>
                <Button size="xs" variant="ghost" aria-label={locale === 'ar' ? 'حذف المنتج' : 'Delete product'} onclick={() => handleDeleteProduct(product.id)}>
                  <Trash2 size={12} />
                </Button>
              </div>
            </CardHeader>

            <CardContent class="p-4">
              {#if item.packages.length === 0}
                <p class="m-0 py-3 text-center text-xs text-muted-foreground">
                  {locale === 'ar' ? 'أضف باقة واحدة على الأقل لهذا المنتج لربط الموردين والتسعير.' : 'Add a package to link Primary/Backup supplier offers and compute pricing.'}
                </p>
              {:else}
                <div class="grid gap-3">
                  {#each item.packages as pkgItem (pkgItem.package.id)}
                    {@const pkg = pkgItem.package}
                    {@const lockedCount = Object.values(pkg.field_policies ?? {}).filter((p) => p === 'manual_locked').length}
                    <div class="grid gap-3 rounded-xl border border-border/70 bg-muted/15 p-3.5">
                      <div class="flex flex-wrap items-start justify-between gap-2">
                        <div class="grid gap-1">
                          <div class="flex flex-wrap items-center gap-2">
                            <span class="text-sm font-semibold text-foreground">
                              {locale === 'ar' ? pkg.name_ar : pkg.name_en}
                            </span>
                            <span class="font-mono text-[11px] text-muted-foreground">{pkg.slug}</span>
                            <Badge variant="secondary" class="text-[10px]">
                              {sourceModelLabel(pkg.source_model ?? product.source_model, locale)}
                            </Badge>
                            <Badge variant="outline" class="text-[11px]">
                              {formatDurationText(pkg.duration_value, pkg.duration_unit, locale)}
                            </Badge>
                            <Badge variant="outline" class="text-[11px]">
                              {activationLabel(pkg.activation_mode, locale)}
                            </Badge>
                            {#if pkg.account_type}
                              <Badge variant="outline" class="text-[10px]">{pkg.account_type}</Badge>
                            {/if}
                            {#if pkg.delivery_mode}
                              <Badge variant="outline" class="text-[10px]">{pkg.delivery_mode}</Badge>
                            {/if}
                            {#if pkg.warranty_days}
                              <Badge variant="info" class="text-[11px]">
                                {locale === 'ar' ? `ضمان ${formatNumber(pkg.warranty_days, locale)} يوم` : `${formatNumber(pkg.warranty_days, locale)}d warranty`}
                              </Badge>
                            {/if}
                            {#if pkg.credit_amount}
                              <Badge variant="lime" class="font-mono text-[11px]">
                                {pkg.credit_amount} {pkg.credit_currency ?? ''}
                              </Badge>
                            {/if}
                            {#if lockedCount > 0}
                              <Badge variant="warning" class="gap-1 text-[10px]">
                                <Lock size={10} />
                                {locale === 'ar' ? `${lockedCount} حقول مقفلة` : `${lockedCount} locked`}
                              </Badge>
                            {/if}
                          </div>
                          {#if pkg.last_synced_at || pkg.sync_status}
                            <div class="flex flex-wrap items-center gap-2 text-[10.5px] text-muted-foreground">
                              <span>{locale === 'ar' ? 'حالة المزامنة:' : 'Sync:'} <strong class="font-mono text-foreground">{pkg.sync_status ?? 'manual'}</strong></span>
                              {#if pkg.last_synced_at}
                                <span>· {formatShortDate(pkg.last_synced_at, locale)}</span>
                              {/if}
                              {#if pkg.min_quantity && (pkg.min_quantity > 1 || pkg.max_quantity)}
                                <span>· {locale === 'ar' ? 'الكمية:' : 'Qty:'} {pkg.min_quantity}–{pkg.max_quantity ?? '∞'}</span>
                              {/if}
                            </div>
                          {/if}
                        </div>

                        <div class="flex flex-wrap items-center gap-2">
                          {#if pkgItem.pricing_preview}
                            <div class="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs">
                              <strong class="font-mono text-emerald-700 dark:text-emerald-300" dir="ltr">
                                {pkgItem.pricing_preview.sell_price} {pkgItem.pricing_preview.display_currency}
                              </strong>
                              <span class="text-[11px] text-muted-foreground" dir="ltr">
                                ({locale === 'ar' ? 'محملة' : 'Landed'}: {pkgItem.pricing_preview.landed_cost} · {locale === 'ar' ? 'ربح' : 'Profit'}: {pkgItem.pricing_preview.net_profit} · {pkgItem.pricing_preview.actual_margin_percent}% · FX {pkgItem.pricing_preview.fx_rate_used})
                              </span>
                            </div>
                          {:else if pkgItem.pricing_error}
                            <Badge variant="warning" class="max-w-[300px] truncate text-[11px]" title={pkgItem.pricing_error}>
                              {pkgItem.pricing_error}
                            </Badge>
                          {/if}

                          <Button
                            size="xs"
                            variant="outline"
                            onclick={() =>
                              (expandedProvenancePkgId =
                                expandedProvenancePkgId === pkg.id ? '' : pkg.id)}
                          >
                            {locale === 'ar' ? 'مصادر الحقول' : 'Field Sources'}
                          </Button>

                          {#if pkgItem.linked_offers.length > 0}
                            <Button
                              size="xs"
                              variant="outline"
                              disabled={syncingPackageId === pkg.id}
                              aria-label={locale === 'ar' ? 'مزامنة الحقول المفتوحة من المورد' : 'Sync unlocked fields from supplier'}
                              onclick={() => handleSyncPackageFields(pkg.id)}
                            >
                              <RefreshCw size={12} class={syncingPackageId === pkg.id ? 'animate-spin' : ''} />
                              <span>{locale === 'ar' ? 'مزامنة' : 'Sync'}</span>
                            </Button>
                          {/if}
                          <Button size="xs" variant="outline" aria-label={pkg.is_visible ? (locale === 'ar' ? 'إخفاء الباقة' : 'Hide package') : (locale === 'ar' ? 'إظهار الباقة' : 'Show package')} onclick={() => togglePackageVisibility(pkg)}>
                            {#if pkg.is_visible}<Eye size={12} />{:else}<EyeOff size={12} />{/if}
                          </Button>
                          <Button size="xs" variant="outline" aria-label={locale === 'ar' ? 'تعديل الباقة' : 'Edit package'} onclick={() => openEditPackage(pkg)}>
                            <Edit3 size={12} />
                          </Button>
                          <Button size="xs" variant="outline" onclick={() => openAttachSheet(product, pkg)}>
                            <Link2 size={12} />
                            {tr(m.commerce_attach_offer)}
                          </Button>
                          <Button size="xs" variant="ghost" aria-label={locale === 'ar' ? 'حذف الباقة' : 'Delete package'} onclick={() => handleDeletePackage(pkg.id)}>
                            <Trash2 size={12} />
                          </Button>
                        </div>
                      </div>

                      {#if expandedProvenancePkgId === pkg.id}
                        <div class="grid gap-1.5 rounded-lg border border-border/60 bg-background/70 p-2.5 text-[11px]">
                          <div class="font-semibold text-foreground">
                            {locale === 'ar' ? 'ملكية الحقول ومصدر وآخر تحديث لكل حقل' : 'Per-Field Ownership, Source & Last Sync Timestamp'}
                          </div>
                          <div class="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                            {#each PACKAGE_POLICY_FIELDS as pf (pf.key)}
                              {@const pol = pkg.field_policies?.[pf.key] ?? 'mulverse_managed'}
                              {@const prov = pkg.field_provenance?.[pf.key]}
                              <div class="flex flex-wrap items-center justify-between gap-1.5 rounded border border-border/40 px-2 py-1">
                                <span class="font-medium text-foreground">{locale === 'ar' ? pf.ar : pf.en}</span>
                                <span class="text-[10.5px] text-muted-foreground">
                                  {fieldPolicyLabel(pol, locale)} · {describeProvenance(prov)}
                                </span>
                              </div>
                            {/each}
                          </div>
                        </div>
                      {/if}

                      <!-- Linked Primary, Backup & Alternative Supplier Offers -->
                      {#if pkgItem.linked_offers.length > 0}
                        <div class="grid gap-1.5 border-t border-border/50 pt-2">
                          {#each pkgItem.linked_offers as lo (lo.link.id)}
                            {@const linkStock = formatStockSummary(lo.offer, locale)}
                            <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-background/80 px-3 py-1.5 text-xs">
                              <div class="flex flex-wrap items-center gap-2">
                                <Badge variant={lo.link.role === 'primary' ? 'brand' : lo.link.role === 'backup' ? 'secondary' : 'outline'} class="gap-1 text-[10px]">
                                  {#if lo.link.role === 'primary'}<Crown size={10} />{/if}
                                  {linkRoleLabel(lo.link.role, locale)} #{lo.link.priority}
                                </Badge>
                                <SupplierMark kind={lo.supplier_kind} size="xs" />
                                <span class="font-medium text-foreground" dir="auto">{lo.offer.name}</span>
                                <Badge variant="outline" class="font-mono text-[10px]">
                                  {getSupplierIdentity(lo.supplier_kind).name} · {lo.supplier_account_label}
                                </Badge>
                                <span class="dash-nums font-mono font-semibold text-foreground" dir="ltr">
                                  {lo.offer.wholesale_cost} {lo.offer.wholesale_currency}
                                </span>
                                <Badge variant={linkStock.variant} class="text-[10px]">
                                  {linkStock.label}
                                </Badge>
                              </div>
                              <div class="flex items-center gap-1">
                                {#if lo.link.role !== 'primary'}
                                  <Button size="xs" variant="ghost" onclick={() => setLinkRole(lo.link.id, 'primary')}>
                                    {locale === 'ar' ? 'أساسي' : 'Set Primary'}
                                  </Button>
                                {/if}
                                {#if lo.link.role === 'alternative'}
                                  <Button size="xs" variant="ghost" onclick={() => setLinkRole(lo.link.id, 'backup')}>
                                    {locale === 'ar' ? 'احتياطي' : 'Set Backup'}
                                  </Button>
                                {/if}
                                <Button size="xs" variant="ghost" aria-label={locale === 'ar' ? 'فك ربط عرض المورّد' : 'Detach supplier offer'} onclick={() => handleDetachLink(lo.link.id)}>
                                  <Unlink size={12} />
                                </Button>
                              </div>
                            </div>
                          {/each}
                        </div>
                      {/if}
                    </div>
                  {/each}
                </div>
              {/if}
            </CardContent>
          </Card>
        {/each}
      </div>

      {#if workspaceTotalPages > 1}
        <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-card px-4 py-2.5 text-xs text-muted-foreground">
          <span class="dash-nums">
            {locale === 'ar'
              ? `الصفحة ${formatNumber(workspacePage, locale)} من ${formatNumber(workspaceTotalPages, locale)} (${formatNumber(filteredWorkspace.length, locale)} منتج)`
              : `Page ${formatNumber(workspacePage, locale)} of ${formatNumber(workspaceTotalPages, locale)} (${formatNumber(filteredWorkspace.length, locale)} products)`}
          </span>
          <div class="flex items-center gap-1.5">
            <Button
              size="xs"
              variant="outline"
              disabled={workspacePage <= 1}
              onclick={() => (workspacePage = Math.max(1, workspacePage - 1))}
            >
              <ChevronLeft size={13} class="rtl:rotate-180" />
              <span>{locale === 'ar' ? 'السابق' : 'Prev'}</span>
            </Button>
            <Button
              size="xs"
              variant="outline"
              disabled={workspacePage >= workspaceTotalPages}
              onclick={() => (workspacePage = Math.min(workspaceTotalPages, workspacePage + 1))}
            >
              <span>{locale === 'ar' ? 'التالي' : 'Next'}</span>
              <ChevronRight size={13} class="rtl:rotate-180" />
            </Button>
          </div>
        </div>
      {/if}
    {/if}
  {:else}
    <!-- Explorer & Supplier Comparison Tab -->
    <div class="grid min-w-0 gap-4">
      <Card class="min-w-0">
        <CardContent class="flex flex-wrap items-center gap-3 p-4">
          <div class="relative min-w-0 w-full sm:min-w-[220px] sm:flex-1">
            <Search size={14} class="pointer-events-none absolute start-3 top-2.5 text-muted-foreground" />
            <Input
              class="ps-8 text-xs"
              aria-label={locale === 'ar' ? 'البحث عن عروض الموردين' : 'Search supplier offers'}
              placeholder={locale === 'ar' ? 'ابحث باسم المنتج أو معرف المورد...' : 'Search offer name or external ID...'}
              bind:value={searchFilter}
            />
          </div>

          <select
            aria-label={locale === 'ar' ? 'تصفية حسب حساب المورد' : 'Filter by supplier account'}
            class="h-9 min-w-0 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground sm:w-auto"
            bind:value={accountFilter}
          >
            <option value="">{locale === 'ar' ? 'جميع حسابات الموردين' : 'All Supplier Accounts'}</option>
            {#each accounts as acc (acc.id)}
              <option value={acc.id}>{getSupplierIdentity(acc.supplier_kind).name} · {acc.account_label}</option>
            {/each}
          </select>

          <select
            aria-label={locale === 'ar' ? 'تصفية حسب التصنيف' : 'Filter by classification'}
            class="h-9 min-w-0 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground sm:w-auto"
            bind:value={classificationFilter}
          >
            <option value="">{locale === 'ar' ? 'كل التصنيفات' : 'All Classifications'}</option>
            <option value="standard_digital">{classificationLabel('standard_digital', locale)}</option>
            <option value="official_credit">{classificationLabel('official_credit', locale)}</option>
            <option value="api_proxy_service">{classificationLabel('api_proxy_service', locale)}</option>
            <option value="excluded_social_boost">{classificationLabel('excluded_social_boost', locale)}</option>
            <option value="excluded_test_item">{classificationLabel('excluded_test_item', locale)}</option>
          </select>

          <select
            aria-label={locale === 'ar' ? 'عدد الصفوف في الصفحة' : 'Rows per page'}
            class="h-9 min-w-0 rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
            bind:value={explorerPageSize}
          >
            <option value={25}>{locale === 'ar' ? '25 / صفحة' : '25 / page'}</option>
            <option value={50}>{locale === 'ar' ? '50 / صفحة' : '50 / page'}</option>
            <option value={100}>{locale === 'ar' ? '100 / صفحة' : '100 / page'}</option>
          </select>

          <label class="flex items-center gap-2 text-xs text-muted-foreground">
            <Switch bind:checked={includeExcluded} />
            <span>{locale === 'ar' ? 'عرض المستبعد' : 'Show Excluded'}</span>
          </label>
        </CardContent>
      </Card>

      {#if comparisonOffers.length > 0}
        <Card class="min-w-0 border-primary/30 bg-primary/5">
          <CardHeader class="flex flex-row items-center justify-between px-4 py-3">
            <div class="flex min-w-0 items-center gap-2">
              <ArrowUpDown size={14} class="shrink-0 text-primary" />
              <CardTitle class="truncate text-sm font-semibold">
                {tr(m.commerce_compare_offers)} — <span class="font-mono">{compareBrandSlug}</span> ({formatNumber(comparisonOffers.length, locale)})
              </CardTitle>
            </div>
            <Button
              size="xs"
              variant="ghost"
              aria-label={locale === 'ar' ? 'إغلاق شريط المقارنة' : 'Close comparison strip'}
              onclick={() => (compareBrandSlug = '')}
            >
              <X size={13} />
            </Button>
          </CardHeader>
          <CardContent class="grid gap-2 px-4 pb-4 sm:grid-cols-2 lg:grid-cols-3">
            {#each comparisonOffers as item, idx (item.offer.id)}
              {@const compStock = formatStockSummary(item.offer, locale)}
              <div class="grid gap-1.5 rounded-lg border border-border bg-card p-3 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <Badge variant={idx === 0 ? 'lime' : 'outline'} class="font-mono text-[10px]">
                    #{idx + 1} {getSupplierIdentity(item.supplier_kind).name} · {item.supplier_account_label}
                  </Badge>
                  <Badge variant={compStock.variant} class="text-[10px]">
                    {compStock.label}
                  </Badge>
                </div>
                <p class="m-0 line-clamp-1 font-medium text-foreground" dir="auto">{item.offer.name}</p>
                <div class="flex items-center justify-between font-mono text-xs">
                  <strong class="dash-nums text-foreground" dir="ltr">
                    {formatPriceAmount(item.offer.wholesale_cost, item.offer.wholesale_currency, locale)}
                  </strong>
                  <span class="text-muted-foreground">{formatDurationText(item.offer.duration_value, item.offer.duration_unit, locale)}</span>
                </div>
                <div class="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{activationLabel(item.offer.activation_mode, locale)}</span>
                  <span>{item.offer.warranty_days ? (locale === 'ar' ? `${formatNumber(item.offer.warranty_days, locale)} يوم` : `${formatNumber(item.offer.warranty_days, locale)}d`) : '—'}</span>
                </div>
              </div>
            {/each}
          </CardContent>
        </Card>
      {/if}

      <Card class="min-w-0">
        <CardContent class="p-0">
          {#if offersQuery.isLoading}
            <MulverseLoader
              variant="section"
              size="sm"
              label={locale === 'ar' ? 'جارٍ تحميل مستكشف العروض...' : 'Loading supplier offers explorer...'}
            />
          {:else if offersQuery.isError && !accessDenied}
            <div class="flex flex-col items-center gap-2.5 p-8 text-center text-xs">
              <AlertTriangle size={18} class="text-destructive" />
              <p class="m-0 font-medium text-foreground">
                {locale === 'ar' ? 'تعذّر تحميل عروض الموردين.' : 'Failed to load supplier offers.'}
              </p>
              <Button size="xs" variant="outline" onclick={refreshAll}>
                {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
              </Button>
            </div>
          {:else if filteredOffers.length === 0}
            <p class="m-0 p-8 text-center text-xs text-muted-foreground">
              {locale === 'ar' ? 'لا توجد عروض مطابقة. جرّب تخفيف شروط التصفية أو مزامنة الموردين.' : 'No synced supplier offers match your filters.'}
            </p>
          {:else}
            <div class="overflow-x-auto">
              <table class="w-full text-start text-xs">
                <thead class="border-b border-border/60 bg-muted/40 text-muted-foreground">
                  <tr>
                    <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'العرض والعلامة' : 'Offer & Brand'}</th>
                    <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'المورد' : 'Supplier'}</th>
                    <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'التكلفة والسعر المرجعي' : 'Wholesale & Ref'}</th>
                    <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'المدة / التفعيل' : 'Duration / Mode'}</th>
                    <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'الضمان' : 'Warranty'}</th>
                    <th class="px-4 py-2.5 text-start font-medium">{locale === 'ar' ? 'المخزون والحالة' : 'Stock & Status'}</th>
                    <th class="px-4 py-2.5 text-end font-medium">{locale === 'ar' ? 'إجراءات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border/50">
                  {#each pagedExplorerOffers as item (item.offer.id)}
                    {@const rowStock = formatStockSummary(item.offer, locale)}
                    <tr class="hover:bg-muted/20">
                      <td class="px-4 py-2.5">
                        <div class="flex items-center gap-2.5">
                          <BrandMark slug={item.suggested_brand_slug} label={item.offer.name} size="sm" {darkTheme} />
                          <div class="grid min-w-0 gap-0.5">
                            <span class="max-w-[260px] truncate font-medium text-foreground" dir="auto">{item.offer.name}</span>
                            {#if item.offer.description}
                              <span class="line-clamp-1 max-w-[260px] text-[11px] text-muted-foreground" dir="auto" title={item.offer.description}>
                                {item.offer.description}
                              </span>
                            {/if}
                            <div class="flex items-center gap-1.5">
                              <span class="font-mono text-[10px] text-muted-foreground" dir="ltr">#{item.offer.external_product_id}</span>
                              {#if item.suggested_brand_slug}
                                <Badge variant="outline" class="text-[10px]">
                                  <Sparkles size={9} class="me-1" />{item.suggested_brand_slug}
                                </Badge>
                              {/if}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td class="px-4 py-2.5">
                        <div class="grid gap-1">
                          <div class="flex items-center gap-1.5">
                            <SupplierMark kind={item.supplier_kind} size="xs" />
                            <span class="text-[11px] font-medium text-foreground">
                              {getSupplierIdentity(item.supplier_kind).name} · {item.supplier_account_label}
                            </span>
                          </div>
                          <Badge variant={classificationBadgeVariant(item.offer.product_classification)} class="w-fit text-[10px]">
                            {classificationLabel(item.offer.product_classification, locale)}
                          </Badge>
                        </div>
                      </td>
                      <td class="dash-nums px-4 py-2.5 font-mono" dir="ltr">
                        <strong class="text-foreground">
                          {formatPriceAmount(item.offer.wholesale_cost, item.offer.wholesale_currency, locale)}
                        </strong>
                        {#if item.offer.price_per > 1}
                          <div class="text-[10px] text-muted-foreground">
                            / {formatNumber(item.offer.price_per, locale)} {locale === 'ar' ? 'وحدة' : 'units'}
                          </div>
                        {/if}
                        {#if item.offer.reference_retail_price}
                          <div class="text-[10px] text-muted-foreground">
                            {locale === 'ar' ? 'تجزئة:' : 'Retail:'} {formatPriceAmount(item.offer.reference_retail_price, item.offer.wholesale_currency, locale)}
                          </div>
                        {/if}
                      </td>
                      <td class="px-4 py-2.5">
                        <div>{formatDurationText(item.offer.duration_value, item.offer.duration_unit, locale)}</div>
                        <div class="text-[10px] text-muted-foreground">{activationLabel(item.offer.activation_mode, locale)}</div>
                      </td>
                      <td class="max-w-[180px] px-4 py-2.5">
                        {#if item.offer.warranty_days != null || item.offer.warranty_summary || item.offer.warranty_kind}
                          <div class="grid gap-0.5 text-[11px]">
                            {#if item.offer.warranty_days != null}
                              <span class="font-medium text-foreground">
                                {locale === 'ar' ? `${formatNumber(item.offer.warranty_days, locale)} يوم` : `${formatNumber(item.offer.warranty_days, locale)}d`}
                              </span>
                            {:else if item.offer.warranty_kind}
                              <span class="font-medium text-foreground">{item.offer.warranty_kind}</span>
                            {/if}
                            {#if item.offer.warranty_summary}
                              <span class="line-clamp-2 text-[10px] text-muted-foreground" dir="auto" title={item.offer.warranty_summary}>
                                {item.offer.warranty_summary}
                              </span>
                            {/if}
                          </div>
                        {:else}
                          <span class="text-muted-foreground">—</span>
                        {/if}
                      </td>
                      <td class="px-4 py-2.5">
                        {#if item.offer.is_excluded}
                          <Badge variant="warning" class="text-[10px]">
                            {item.offer.exclusion_reason ?? (locale === 'ar' ? 'مستبعد' : 'Excluded')}
                          </Badge>
                        {:else}
                          <Badge variant={rowStock.variant} class="text-[10px]">
                            {rowStock.label}
                          </Badge>
                        {/if}
                      </td>
                      <td class="px-4 py-2.5 text-end">
                        <div class="flex justify-end gap-1">
                          <Button
                            size="xs"
                            variant="outline"
                            onclick={() => {
                              detailOffer = item;
                              detailOpen = true;
                            }}
                          >
                            <Eye size={11} />
                            {locale === 'ar' ? 'تفاصيل' : 'Details'}
                          </Button>
                          <Button
                            size="xs"
                            variant="outline"
                            onclick={() => void goto(`/compare?pin=${encodeURIComponent(item.offer.id)}`)}
                          >
                            <ArrowUpDown size={11} />
                            {locale === 'ar' ? 'مقارنة' : 'Compare'}
                          </Button>
                          {#if !item.offer.is_excluded}
                            <Button size="xs" variant="default" onclick={() => void openMapOfferSheet(item)}>
                              {locale === 'ar' ? 'ربط / تحويل' : 'Map Offer'}
                            </Button>
                          {/if}
                        </div>
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-4 py-3 text-xs text-muted-foreground">
              <span class="dash-nums">
                {locale === 'ar'
                  ? `عرض ${formatNumber((explorerPage - 1) * explorerPageSize + 1, locale)}–${formatNumber(Math.min(explorerPage * explorerPageSize, filteredOffers.length), locale)} من ${formatNumber(filteredOffers.length, locale)} (الصفحة ${formatNumber(explorerPage, locale)} من ${formatNumber(explorerTotalPages, locale)})`
                  : `Showing ${formatNumber((explorerPage - 1) * explorerPageSize + 1, locale)}–${formatNumber(Math.min(explorerPage * explorerPageSize, filteredOffers.length), locale)} of ${formatNumber(filteredOffers.length, locale)} (Page ${formatNumber(explorerPage, locale)} of ${formatNumber(explorerTotalPages, locale)})`}
              </span>
              {#if explorerTotalPages > 1}
                <div class="flex items-center gap-1.5">
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={explorerPage <= 1}
                    aria-label={locale === 'ar' ? 'الصفحة السابقة' : 'Previous page'}
                    onclick={() => (explorerPage = Math.max(1, explorerPage - 1))}
                  >
                    <ChevronLeft size={13} class="rtl:rotate-180" />
                    <span>{locale === 'ar' ? 'السابق' : 'Prev'}</span>
                  </Button>
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={explorerPage >= explorerTotalPages}
                    aria-label={locale === 'ar' ? 'الصفحة التالية' : 'Next page'}
                    onclick={() => (explorerPage = Math.min(explorerTotalPages, explorerPage + 1))}
                  >
                    <span>{locale === 'ar' ? 'التالي' : 'Next'}</span>
                    <ChevronRight size={13} class="rtl:rotate-180" />
                  </Button>
                </div>
              {/if}
            </div>
          {/if}
        </CardContent>
      </Card>
    </div>
  {/if}
</section>

<!-- Product Sheet -->
<Sheet bind:open={productSheetOpen}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="flex-row items-center justify-between border-b border-border px-5 py-3.5">
      <SheetTitle class="text-base font-semibold">
        {editingProduct ? (locale === 'ar' ? 'تعديل المنتج' : 'Edit Canonical Product') : tr(m.commerce_create_product)}
      </SheetTitle>
      <Button
        variant="ghost"
        size="icon"
        aria-label={locale === 'ar' ? 'إغلاق نافذة المنتج' : 'Close product dialog'}
        onclick={() => (productSheetOpen = false)}
      >
        <X size={15} />
      </Button>
    </SheetHeader>
    <form class="grid gap-4 overflow-y-auto p-5" onsubmit={submitProductForm}>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="grid gap-1.5">
          <Label for="prod-brand">{locale === 'ar' ? 'شعار العلامة (Mulverse Registry)' : 'Brand Asset (SVG Logo)'}</Label>
          <div class="flex items-center gap-2">
            <BrandMark slug={prodBrandSlug || prodSlug} label={prodNameEn || 'Brand'} size="sm" {darkTheme} />
            <select
              id="prod-brand"
              class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
              value={prodBrandSlug}
              onchange={(e) => handleBrandPickerChange(e.currentTarget.value)}
            >
              <option value="">{locale === 'ar' ? '— مخصص / بدون شعار —' : '— Custom / Monogram —'}</option>
              {#each brands as b (b.slug)}
                <option value={b.slug}>{b.name_en} ({b.slug})</option>
              {/each}
            </select>
          </div>
        </div>
        <div class="grid gap-1.5">
          <Label for="prod-slug">{locale === 'ar' ? 'المعرف (Slug)' : 'Slug'}</Label>
          <Input id="prod-slug" required disabled={Boolean(editingProduct)} bind:value={prodSlug} placeholder="chatgpt-plus" />
        </div>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="grid gap-1.5">
          <Label for="prod-cat">{locale === 'ar' ? 'الفئة' : 'Category'}</Label>
          <select id="prod-cat" class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={prodCategoryId}>
            {#each categories as c (c.id)}
              <option value={c.id}>{locale === 'ar' ? c.name_ar : c.name_en} ({c.id})</option>
            {/each}
          </select>
        </div>
        <div class="grid gap-1.5">
          <Label for="prod-cls">{locale === 'ar' ? 'تصنيف الخدمة' : 'Classification'}</Label>
          <select id="prod-cls" class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={prodClassification}>
            <option value="standard_digital">{classificationLabel('standard_digital', locale)}</option>
            <option value="official_credit">{classificationLabel('official_credit', locale)}</option>
            <option value="api_proxy_service">{classificationLabel('api_proxy_service', locale)}</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="grid gap-1.5">
          <Label for="prod-model">{locale === 'ar' ? 'نموذج المصدر' : 'Sourcing Model'}</Label>
          <select id="prod-model" class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={prodSourceModel}>
            <option value="hybrid">{sourceModelLabel('hybrid', locale)}</option>
            <option value="supplier_backed">{sourceModelLabel('supplier_backed', locale)}</option>
            <option value="manual">{sourceModelLabel('manual', locale)}</option>
          </select>
        </div>
        <div class="grid gap-1.5">
          <Label for="prod-aliases">{locale === 'ar' ? 'المعرفات البديلة (مفصولة بفاصلة)' : 'Aliases (comma-separated)'}</Label>
          <Input id="prod-aliases" dir="ltr" bind:value={prodAliases} placeholder="openai, chatgpt-plus" />
        </div>
      </div>

      <div class="grid gap-1.5">
        <Label for="prod-img">{locale === 'ar' ? 'رابط صورة مخصص (اختياري)' : 'Custom Image URL (optional)'}</Label>
        <Input id="prod-img" dir="ltr" bind:value={prodImageUrl} placeholder="/brands/custom.svg or https://..." />
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="grid gap-1.5">
          <Label for="prod-ar">{locale === 'ar' ? 'الاسم بالعربية' : 'Arabic Name'}</Label>
          <Input id="prod-ar" required bind:value={prodNameAr} />
        </div>
        <div class="grid gap-1.5">
          <Label for="prod-en">{locale === 'ar' ? 'الاسم بالإنجليزية' : 'English Name'}</Label>
          <Input id="prod-en" required bind:value={prodNameEn} />
        </div>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="grid gap-1.5">
          <Label for="prod-dar">{locale === 'ar' ? 'الوصف بالعربية' : 'Arabic Description'}</Label>
          <Textarea id="prod-dar" rows={2} bind:value={prodDescAr} />
        </div>
        <div class="grid gap-1.5">
          <Label for="prod-den">{locale === 'ar' ? 'الوصف بالإنجليزية' : 'English Description'}</Label>
          <Textarea id="prod-den" rows={2} bind:value={prodDescEn} />
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="grid gap-1.5">
          <Label for="prod-status">{locale === 'ar' ? 'حالة التحضير' : 'Workflow Status'}</Label>
          <select id="prod-status" class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={prodStatus}>
            <option value="ready">{locale === 'ar' ? 'جاهز للنشر' : 'Ready for Publish'}</option>
            <option value="draft">{locale === 'ar' ? 'مسودة' : 'Draft'}</option>
            <option value="archived">{locale === 'ar' ? 'مؤرشف' : 'Archived'}</option>
          </select>
        </div>
        <div class="grid gap-1.5">
          <Label for="prod-order">{locale === 'ar' ? 'الترتيب' : 'Display Order'}</Label>
          <Input id="prod-order" type="number" bind:value={prodOrder} />
        </div>
      </div>

      <div class="grid gap-2 rounded-lg border border-border/60 p-3 text-xs">
        <span class="font-medium text-foreground">
          {locale === 'ar' ? 'ملكية حقول المنتج وسياسة التحديث' : 'Product Field Ownership Policies'}
        </span>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {#each PRODUCT_POLICY_FIELDS as pf (pf.key)}
            {@const pProv = editingProduct?.field_provenance?.[pf.key]}
            <div class="grid gap-1 rounded border border-border/50 bg-background px-2 py-1.5">
              <div class="flex items-center justify-between gap-2">
                <span class="truncate text-[11px] font-medium">{locale === 'ar' ? pf.ar : pf.en}</span>
                <select
                  aria-label={pf.en}
                  class="h-7 rounded border border-input bg-background px-1.5 text-[11px]"
                  value={prodFieldPolicies[pf.key] ?? 'mulverse_managed'}
                  onchange={(ev) => {
                    prodFieldPolicies = {
                      ...prodFieldPolicies,
                      [pf.key]: ev.currentTarget.value as FieldSourcePolicy,
                    };
                  }}
                >
                  <option value="mulverse_managed">{fieldPolicyLabel('mulverse_managed', locale)}</option>
                  <option value="supplier_managed">{fieldPolicyLabel('supplier_managed', locale)}</option>
                  <option value="manual_locked">{fieldPolicyLabel('manual_locked', locale)}</option>
                </select>
              </div>
              {#if pProv}
                <span class="text-[10px] text-muted-foreground">{describeProvenance(pProv)}</span>
              {/if}
            </div>
          {/each}
        </div>
      </div>

      <div class="flex flex-wrap gap-4 rounded-lg border border-border/70 p-3 text-xs">
        <label class="flex items-center gap-2"><Switch bind:checked={prodVisible} /> {locale === 'ar' ? 'مرئي في المتجر' : 'Storefront Visible'}</label>
        <label class="flex items-center gap-2"><Switch bind:checked={prodFeatured} /> {locale === 'ar' ? 'منتج مميز' : 'Featured'}</label>
      </div>

      <div class="flex justify-end gap-2">
        <Button type="button" variant="outline" onclick={() => (productSheetOpen = false)}>{tr(m.dashboard_cancel)}</Button>
        <Button type="submit" disabled={savingProduct}>
          {savingProduct ? '...' : (locale === 'ar' ? 'حفظ المنتج' : 'Save Product')}
        </Button>
      </div>
    </form>
  </SheetContent>
</Sheet>

<!-- Package Sheet -->
<Sheet bind:open={packageSheetOpen}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="flex-row items-center justify-between border-b border-border px-5 py-3.5">
      <SheetTitle class="text-base font-semibold">
        {editingPackage ? (locale === 'ar' ? 'تعديل الباقة' : 'Edit Package') : tr(m.commerce_create_package)}
      </SheetTitle>
      <Button
        variant="ghost"
        size="icon"
        aria-label={locale === 'ar' ? 'إغلاق نافذة الباقة' : 'Close package dialog'}
        onclick={() => (packageSheetOpen = false)}
      >
        <X size={15} />
      </Button>
    </SheetHeader>
    <form class="grid gap-4 overflow-y-auto p-5" onsubmit={submitPackageForm}>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="grid gap-1.5">
          <Label for="pkg-slug">{locale === 'ar' ? 'المعرف (Slug)' : 'Slug'}</Label>
          <Input id="pkg-slug" required disabled={Boolean(editingPackage)} bind:value={pkgSlug} placeholder="plus-1m" />
        </div>
        <div class="grid gap-1.5">
          <Label for="pkg-act">{locale === 'ar' ? 'طريقة التفعيل' : 'Activation Mode'}</Label>
          <select id="pkg-act" class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={pkgActivation}>
            <option value="account">{activationLabel('account', locale)}</option>
            <option value="slot">{activationLabel('slot', locale)}</option>
            <option value="account_upgrade">{activationLabel('account_upgrade', locale)}</option>
            <option value="email_service">{activationLabel('email_service', locale)}</option>
            <option value="license_key">{activationLabel('license_key', locale)}</option>
            <option value="instant_code">{activationLabel('instant_code', locale)}</option>
            <option value="token_topup">{activationLabel('token_topup', locale)}</option>
            <option value="manual">{activationLabel('manual', locale)}</option>
            <option value="unspecified">{activationLabel('unspecified', locale)}</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="grid gap-1.5">
          <Label for="pkg-ar">{locale === 'ar' ? 'الاسم بالعربية' : 'Arabic Name'}</Label>
          <Input id="pkg-ar" required bind:value={pkgNameAr} />
        </div>
        <div class="grid gap-1.5">
          <Label for="pkg-en">{locale === 'ar' ? 'الاسم بالإنجليزية' : 'English Name'}</Label>
          <Input id="pkg-en" required bind:value={pkgNameEn} />
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="grid gap-1.5">
          <Label for="pkg-dv">{locale === 'ar' ? 'المدة' : 'Duration Value'}</Label>
          <Input id="pkg-dv" type="number" min="1" placeholder="1" bind:value={pkgDurVal} />
        </div>
        <div class="grid gap-1.5">
          <Label for="pkg-du">{locale === 'ar' ? 'الوحدة' : 'Unit'}</Label>
          <select id="pkg-du" class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={pkgDurUnit}>
            <option value="">{locale === 'ar' ? 'بدون' : 'None'}</option>
            <option value="day">{locale === 'ar' ? 'أيام' : 'Days'}</option>
            <option value="month">{locale === 'ar' ? 'أشهر' : 'Months'}</option>
            <option value="year">{locale === 'ar' ? 'سنوات' : 'Years'}</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="grid gap-1.5">
          <Label for="pkg-wk">{locale === 'ar' ? 'نوع الضمان' : 'Warranty Kind'}</Label>
          <select id="pkg-wk" class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={pkgWarrantyKind}>
            <option value="full">{locale === 'ar' ? 'ضمان كامل' : 'Full Warranty'}</option>
            <option value="replacement">{locale === 'ar' ? 'استبدال' : 'Replacement'}</option>
            <option value="partial">{locale === 'ar' ? 'ضمان جزئي' : 'Partial'}</option>
            <option value="none">{locale === 'ar' ? 'بدون ضمان' : 'No Warranty'}</option>
          </select>
        </div>
        <div class="grid gap-1.5">
          <Label for="pkg-wd">{locale === 'ar' ? 'أيام الضمان' : 'Warranty Days'}</Label>
          <Input id="pkg-wd" type="number" min="0" bind:value={pkgWarrantyDays} />
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="grid gap-1.5">
          <Label for="pkg-ca">{locale === 'ar' ? 'قيمة الرصيد (للـ API)' : 'Credit Amount (API/Top-up)'}</Label>
          <Input id="pkg-ca" placeholder="10" bind:value={pkgCreditAmount} />
        </div>
        <div class="grid gap-1.5">
          <Label for="pkg-cc">{locale === 'ar' ? 'عملة الرصيد' : 'Credit Currency'}</Label>
          <Input id="pkg-cc" placeholder="USD" bind:value={pkgCreditCurrency} />
        </div>
      </div>

      <div class="grid grid-cols-1 gap-3 rounded-lg border border-border/60 bg-muted/15 p-3 sm:grid-cols-3">
        <div class="grid gap-1">
          <Label for="pkg-smodel">{locale === 'ar' ? 'نموذج المصدر' : 'Source Model'}</Label>
          <select id="pkg-smodel" class="flex h-9 w-full rounded-md border border-input bg-background px-2 text-xs" bind:value={pkgSourceModel}>
            <option value="">{locale === 'ar' ? 'وراثة من المنتج' : 'Inherit from Product'}</option>
            <option value="hybrid">{sourceModelLabel('hybrid', locale)}</option>
            <option value="supplier_backed">{sourceModelLabel('supplier_backed', locale)}</option>
            <option value="manual">{sourceModelLabel('manual', locale)}</option>
          </select>
        </div>
        <div class="grid gap-1">
          <Label for="pkg-acct">{locale === 'ar' ? 'نوع الحساب' : 'Account Type'}</Label>
          <Input id="pkg-acct" bind:value={pkgAccountType} placeholder={locale === 'ar' ? 'خاص / مشترك' : 'private / shared'} />
        </div>
        <div class="grid gap-1">
          <Label for="pkg-deliv">{locale === 'ar' ? 'طريقة التسليم' : 'Delivery Mode'}</Label>
          <Input id="pkg-deliv" bind:value={pkgDeliveryMode} placeholder={locale === 'ar' ? 'فوري / يدوي' : 'instant / manual'} />
        </div>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="grid gap-1.5">
          <Label for="pkg-rel-ar">{locale === 'ar' ? 'ملاحظة الموثوقية (عربي)' : 'Reliability Note (AR)'}</Label>
          <Input id="pkg-rel-ar" bind:value={pkgReliabilityAr} placeholder="تفعيل رسمي ومضمون" />
        </div>
        <div class="grid gap-1.5">
          <Label for="pkg-rel-en">{locale === 'ar' ? 'ملاحظة الموثوقية (إنجليزي)' : 'Reliability Note (EN)'}</Label>
          <Input id="pkg-rel-en" bind:value={pkgReliabilityEn} placeholder="Verified stable fulfillment" />
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div class="grid gap-1">
          <Label for="pkg-msk">{locale === 'ar' ? 'المخزون اليدوي' : 'Manual Stock'}</Label>
          <select id="pkg-msk" class="flex h-9 w-full rounded-md border border-input bg-background px-2 text-xs" bind:value={pkgManualStockKind}>
            <option value="">{locale === 'ar' ? 'من المورد' : 'From Supplier'}</option>
            <option value="finite">{locale === 'ar' ? 'محدود (عددي)' : 'Finite'}</option>
            <option value="unlimited">{locale === 'ar' ? 'غير محدود' : 'Unlimited'}</option>
            <option value="on_demand">{locale === 'ar' ? 'عند الطلب' : 'On Demand'}</option>
            <option value="removed">{locale === 'ar' ? 'نفد المخزون' : 'Out / Removed'}</option>
          </select>
        </div>
        <div class="grid gap-1">
          <Label for="pkg-msq">{locale === 'ar' ? 'الكمية اليدوية' : 'Manual Qty'}</Label>
          <Input id="pkg-msq" type="number" min="0" dir="ltr" bind:value={pkgManualStockQty} placeholder="10" />
        </div>
        <div class="grid gap-1">
          <Label for="pkg-minq">{locale === 'ar' ? 'أقل كمية' : 'Min Qty'}</Label>
          <Input id="pkg-minq" type="number" min="1" dir="ltr" bind:value={pkgMinQty} />
        </div>
        <div class="grid gap-1">
          <Label for="pkg-maxq">{locale === 'ar' ? 'أقصى كمية' : 'Max Qty'}</Label>
          <Input id="pkg-maxq" type="number" min="1" dir="ltr" bind:value={pkgMaxQty} placeholder="∞" />
        </div>
      </div>

      <!-- Custom Package Attributes -->
      <div class="grid gap-2 rounded-lg border border-border/60 p-3 text-xs">
        <div class="flex items-center justify-between">
          <span class="font-medium text-foreground">{locale === 'ar' ? 'خصائص إضافية للباقة' : 'Package Attributes'}</span>
          <Button type="button" size="xs" variant="outline" onclick={addPackageAttribute}>
            <Plus size={11} />
            {locale === 'ar' ? 'إضافة خاصية' : 'Add Attribute'}
          </Button>
        </div>
        {#each pkgAttributes as attr, idx (idx)}
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <Input dir="ltr" placeholder="key" bind:value={attr.id} />
            <Input placeholder="Label EN" bind:value={attr.label_en} />
            <Input placeholder="التسمية AR" bind:value={attr.label_ar} />
            <Input placeholder="Value EN" bind:value={attr.value_en} />
            <div class="flex items-center gap-1">
              <Input placeholder="القيمة AR" bind:value={attr.value_ar} />
              <Button type="button" size="xs" variant="ghost" aria-label="Remove attribute" onclick={() => removePackageAttribute(idx)}>
                <Trash2 size={12} />
              </Button>
            </div>
          </div>
        {/each}
      </div>

      <!-- Per-Field Sync Source Policies -->
      <div class="grid gap-2 rounded-lg border border-border/60 p-3 text-xs">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-medium text-foreground">{locale === 'ar' ? 'سياسات مزامنة الحقول (منع الكتابة فوق التعديلات)' : 'Per-Field Sync Policies'}</span>
          {#if editingPackage}
            <label class="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Switch bind:checked={pkgLockEdited} />
              <span>{locale === 'ar' ? 'قفل الحقول المعدّلة تلقائياً' : 'Lock edited fields'}</span>
            </label>
          {/if}
        </div>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {#each PACKAGE_POLICY_FIELDS as pf (pf.key)}
            {@const prov = editingPackage?.field_provenance?.[pf.key]}
            <div class="grid gap-1 rounded border border-border/50 bg-background px-2 py-1.5">
              <div class="flex items-center justify-between gap-2">
                <span class="truncate text-[11px] font-medium">{locale === 'ar' ? pf.ar : pf.en}</span>
                <select
                  aria-label={pf.en}
                  class="h-7 rounded border border-input bg-background px-1.5 text-[11px]"
                  value={pkgFieldPolicies[pf.key] ?? 'mulverse_managed'}
                  onchange={(ev) => {
                    pkgFieldPolicies = {
                      ...pkgFieldPolicies,
                      [pf.key]: ev.currentTarget.value as FieldSourcePolicy,
                    };
                  }}
                >
                  <option value="mulverse_managed">{fieldPolicyLabel('mulverse_managed', locale)}</option>
                  <option value="supplier_managed">{fieldPolicyLabel('supplier_managed', locale)}</option>
                  <option value="derived">{fieldPolicyLabel('derived', locale)}</option>
                  <option value="manual_locked">{fieldPolicyLabel('manual_locked', locale)}</option>
                </select>
              </div>
              {#if prov}
                <span class="text-[10px] text-muted-foreground">{describeProvenance(prov)}</span>
              {/if}
            </div>
          {/each}
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="grid gap-1.5">
          <Label for="pkg-st">{locale === 'ar' ? 'الحالة' : 'Status'}</Label>
          <select id="pkg-st" class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={pkgStatus}>
            <option value="ready">{locale === 'ar' ? 'جاهز' : 'Ready'}</option>
            <option value="draft">{locale === 'ar' ? 'مسودة' : 'Draft'}</option>
            <option value="archived">{locale === 'ar' ? 'مؤرشف' : 'Archived'}</option>
          </select>
        </div>
        <div class="grid gap-1.5">
          <Label for="pkg-ord">{locale === 'ar' ? 'الترتيب' : 'Order'}</Label>
          <Input id="pkg-ord" type="number" bind:value={pkgOrder} />
        </div>
      </div>

      <div class="flex flex-wrap gap-4 rounded-lg border border-border/70 p-3 text-xs">
        <label class="flex items-center gap-2"><Switch bind:checked={pkgVisible} /> {locale === 'ar' ? 'مرئي' : 'Visible'}</label>
        <label class="flex items-center gap-2"><Switch bind:checked={pkgFeatured} /> {locale === 'ar' ? 'مميز' : 'Featured'}</label>
      </div>

      <div class="flex justify-end gap-2">
        <Button type="button" variant="outline" onclick={() => (packageSheetOpen = false)}>{tr(m.dashboard_cancel)}</Button>
        <Button type="submit" disabled={savingPackage}>
          {savingPackage ? '...' : (locale === 'ar' ? 'حفظ الباقة' : 'Save Package')}
        </Button>
      </div>
    </form>
  </SheetContent>
</Sheet>

<!-- Attach Supplier Offer Sheet -->
<Sheet bind:open={attachSheetOpen}>
  <SheetContent side="end" class="flex max-w-xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="flex-row items-center justify-between border-b border-border px-5 py-3.5">
      <SheetTitle class="text-base font-semibold">
        {tr(m.commerce_attach_offer)} — {attachTargetPackage ? (locale === 'ar' ? attachTargetPackage.name_ar : attachTargetPackage.name_en) : ''}
      </SheetTitle>
      <Button
        variant="ghost"
        size="icon"
        aria-label={locale === 'ar' ? 'إغلاق نافذة ربط المورد' : 'Close attach offer dialog'}
        onclick={() => (attachSheetOpen = false)}
      >
        <X size={15} />
      </Button>
    </SheetHeader>
    <form class="grid gap-4 overflow-y-auto p-5" onsubmit={submitAttachForm}>
      <p class="m-0 text-xs text-muted-foreground">
        {locale === 'ar'
          ? 'يُمنع خلط خدمات البروكسي مع الاشتراكات العادية أو ربط مدة/تفعيل متعارض تلقائياً.'
          : 'Excluded items, API proxy mixing, and duration or activation mode mismatches are enforced automatically.'}
      </p>

      <div class="grid gap-1.5">
        <Label for="att-offer">{locale === 'ar' ? 'عرض المورد المتوافق' : 'Compatible Supplier Offer'}</Label>
        <select
          id="att-offer"
          required
          class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
          bind:value={attachOfferId}
        >
          <option value="">{locale === 'ar' ? '— اختر عرض مورد —' : '— Select compatible offer —'}</option>
          {#each compatibleOffersForAttach as item (item.offer.id)}
            <option value={item.offer.id}>
              [{getSupplierIdentity(item.supplier_kind).name} · {item.supplier_account_label}] {item.offer.name} — {formatPriceAmount(item.offer.wholesale_cost, item.offer.wholesale_currency, locale)} ({item.offer.is_available ? (locale === 'ar' ? 'متوفر' : 'In Stock') : (locale === 'ar' ? 'غير متوفر' : 'Out')})
            </option>
          {/each}
        </select>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="grid gap-1.5">
          <Label for="att-role">{locale === 'ar' ? 'الدور' : 'Link Role'}</Label>
          <select id="att-role" class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs" bind:value={attachRole}>
            <option value="primary">{locale === 'ar' ? 'مورد أساسي (Primary)' : 'Primary Supplier'}</option>
            <option value="backup">{locale === 'ar' ? 'مورد احتياطي (Backup)' : 'Backup Failover'}</option>
            <option value="alternative">{locale === 'ar' ? 'مورد بديل للمقارنة (Alternative)' : 'Alternative Supplier'}</option>
          </select>
        </div>
        <div class="grid gap-1.5">
          <Label for="att-pri">{locale === 'ar' ? 'الأولوية' : 'Priority'}</Label>
          <Input id="att-pri" type="number" bind:value={attachPriority} />
        </div>
      </div>

      <div class="grid gap-1.5">
        <Label for="att-notes">{locale === 'ar' ? 'ملاحظات (اختياري)' : 'Notes'}</Label>
        <Input id="att-notes" bind:value={attachNotes} />
      </div>

      <div class="flex justify-end gap-2">
        <Button type="button" variant="outline" onclick={() => (attachSheetOpen = false)}>{tr(m.dashboard_cancel)}</Button>
        <Button type="submit" disabled={savingAttach || !attachOfferId}>
          <CheckCircle2 size={13} />
          {savingAttach ? '...' : tr(m.commerce_attach_offer)}
        </Button>
      </div>
    </form>
  </SheetContent>
</Sheet>

<!-- Duplicate-Safe Offer Review & Mapping Sheet -->
<Sheet bind:open={mapSheetOpen}>
  <SheetContent side="end" class="flex max-w-2xl flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="flex-row items-center justify-between border-b border-border px-5 py-3.5">
      <SheetTitle class="text-base font-semibold">
        {locale === 'ar' ? 'مراجعة وربط عرض المورد بكتالوج مالفيرس' : 'Review & Map Supplier Offer'}
      </SheetTitle>
      <Button
        variant="ghost"
        size="icon"
        aria-label={locale === 'ar' ? 'إغلاق نافذة الربط' : 'Close mapping sheet'}
        onclick={() => (mapSheetOpen = false)}
      >
        <X size={15} />
      </Button>
    </SheetHeader>
    {#if mapOffer}
      <form class="grid gap-4 overflow-y-auto p-5 text-xs" onsubmit={submitMapOfferForm}>
        <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/25 p-3">
          <div class="flex items-center gap-2.5">
            <SupplierMark kind={mapOffer.supplier_kind} size="sm" />
            <div class="grid gap-0.5">
              <strong class="text-sm text-foreground" dir="auto">{mapOffer.offer.name}</strong>
              <span class="text-[11px] text-muted-foreground">
                {getSupplierIdentity(mapOffer.supplier_kind).name} · {mapOffer.supplier_account_label} · #{mapOffer.offer.external_product_id}
              </span>
            </div>
          </div>
          <Badge variant="outline" class="font-mono" dir="ltr">
            {formatPriceAmount(mapOffer.offer.wholesale_cost, mapOffer.offer.wholesale_currency, locale)}
          </Badge>
        </div>

        {#if mapLoading}
          <MulverseLoader variant="section" size="sm" label={locale === 'ar' ? 'جارٍ فحص التكرارات واقتراح المنتجات المطابقة...' : 'Checking existing catalog to prevent duplicates...'} />
        {:else if mapSuggestions && mapSuggestions.candidates.length > 0}
          <div class="grid gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
            <div class="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
              <Sparkles size={13} />
              <span>
                {locale === 'ar'
                  ? 'تم العثور على منتج مالفيرس مطابق — يُنصح بالربط به لتجنب التكرار:'
                  : 'Matching Mulverse product(s) detected — link to avoid duplicates:'}
              </span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              {#each mapSuggestions.candidates.slice(0, 5) as cand (cand.product_id)}
                <Button
                  type="button"
                  size="xs"
                  variant={mapMode === 'link_existing' && mapExistingProductId === cand.product_id ? 'default' : 'outline'}
                  onclick={() => {
                    mapMode = 'link_existing';
                    mapExistingProductId = cand.product_id;
                    mapExistingPackageId = cand.compatible_packages[0]?.id ?? '';
                  }}
                >
                  {locale === 'ar' ? cand.name_ar : cand.name_en} ({cand.slug}) · {cand.match_reason}
                </Button>
              {/each}
            </div>
          </div>
        {/if}

        <div class="grid grid-cols-2 gap-2">
          <Button
            type="button"
            size="sm"
            variant={mapMode === 'link_existing' ? 'default' : 'outline'}
            onclick={() => (mapMode = 'link_existing')}
          >
            {locale === 'ar' ? 'ربط بمنتج مالفيرس موجود' : 'Link to Existing Product'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mapMode === 'create_product' ? 'default' : 'outline'}
            onclick={() => (mapMode = 'create_product')}
          >
            {locale === 'ar' ? 'إنشاء منتج جديد' : 'Create New Product'}
          </Button>
        </div>

        {#if mapMode === 'link_existing'}
          <div class="grid gap-3 rounded-lg border border-border/70 p-3">
            <div class="grid gap-1">
              <Label for="map-prod">{locale === 'ar' ? 'منتج مالفيرس المعتمد' : 'Canonical Mulverse Product'}</Label>
              <select
                id="map-prod"
                required
                class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                value={mapExistingProductId}
                onchange={(ev) => {
                  mapExistingProductId = ev.currentTarget.value;
                  mapExistingPackageId = '';
                }}
              >
                <option value="">{locale === 'ar' ? '— اختر منتجاً موجوداً —' : '— Select existing product —'}</option>
                {#each workspace as w (w.product.id)}
                  <option value={w.product.id}>
                    {locale === 'ar' ? w.product.name_ar : w.product.name_en} ({w.product.slug})
                  </option>
                {/each}
              </select>
            </div>
            {#if selectedMapProduct}
              <div class="grid gap-1">
                <Label for="map-pkg">{locale === 'ar' ? 'الباقة المستهدفة' : 'Target Package'}</Label>
                <select
                  id="map-pkg"
                  class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                  bind:value={mapExistingPackageId}
                >
                  <option value="">{locale === 'ar' ? '+ إنشاء باقة جديدة داخل هذا المنتج' : '+ Create new package under this product'}</option>
                  {#each selectedMapProduct.packages as p (p.package.id)}
                    <option value={p.package.id}>
                      {locale === 'ar' ? p.package.name_ar : p.package.name_en} ({p.package.slug})
                    </option>
                  {/each}
                </select>
              </div>
            {/if}
          </div>
        {:else}
          <div class="grid gap-3 rounded-lg border border-border/70 p-3">
            <div class="grid grid-cols-2 gap-2.5">
              <div class="grid gap-1">
                <Label for="map-np-slug">{locale === 'ar' ? 'معرف المنتج (Slug)' : 'Product Slug'}</Label>
                <Input id="map-np-slug" dir="ltr" required bind:value={mapNewProdSlug} />
              </div>
              <div class="grid gap-1">
                <Label for="map-np-cat">{locale === 'ar' ? 'الفئة' : 'Category'}</Label>
                <select id="map-np-cat" class="flex h-9 w-full rounded-md border border-input bg-background px-2 text-xs" bind:value={mapNewProdCat}>
                  {#each categories as c (c.id)}<option value={c.id}>{locale === 'ar' ? c.name_ar : c.name_en}</option>{/each}
                </select>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div class="grid gap-1">
                <Label for="map-np-ar">{locale === 'ar' ? 'اسم المنتج (عربي)' : 'Product Name (AR)'}</Label>
                <Input id="map-np-ar" required bind:value={mapNewProdNameAr} />
              </div>
              <div class="grid gap-1">
                <Label for="map-np-en">{locale === 'ar' ? 'اسم المنتج (إنجليزي)' : 'Product Name (EN)'}</Label>
                <Input id="map-np-en" required bind:value={mapNewProdNameEn} />
              </div>
            </div>
          </div>
        {/if}

        {#if mapMode === 'create_product' || !mapExistingPackageId}
          <div class="grid gap-2.5 rounded-lg border border-border/70 bg-muted/15 p-3">
            <span class="font-semibold text-foreground">{locale === 'ar' ? 'بيانات الباقة الجديدة' : 'New Package Details'}</span>
            <div class="grid grid-cols-2 gap-2.5">
              <div class="grid gap-1">
                <Label for="map-pkg-slug">{locale === 'ar' ? 'معرف الباقة (Slug)' : 'Package Slug'}</Label>
                <Input id="map-pkg-slug" dir="ltr" required bind:value={mapNewPkgSlug} />
              </div>
              <div class="grid gap-1">
                <Label for="map-pkg-act">{locale === 'ar' ? 'طريقة التفعيل' : 'Activation'}</Label>
                <select id="map-pkg-act" class="flex h-9 w-full rounded-md border border-input bg-background px-2 text-xs" bind:value={mapNewPkgActivation}>
                  <option value="account">{activationLabel('account', locale)}</option>
                  <option value="slot">{activationLabel('slot', locale)}</option>
                  <option value="account_upgrade">{activationLabel('account_upgrade', locale)}</option>
                  <option value="email_service">{activationLabel('email_service', locale)}</option>
                  <option value="license_key">{activationLabel('license_key', locale)}</option>
                  <option value="instant_code">{activationLabel('instant_code', locale)}</option>
                  <option value="token_topup">{activationLabel('token_topup', locale)}</option>
                  <option value="manual">{activationLabel('manual', locale)}</option>
                  <option value="unspecified">{activationLabel('unspecified', locale)}</option>
                </select>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div class="grid gap-1">
                <Label for="map-pkg-ar">{locale === 'ar' ? 'اسم الباقة (عربي)' : 'Package Name (AR)'}</Label>
                <Input id="map-pkg-ar" required bind:value={mapNewPkgNameAr} />
              </div>
              <div class="grid gap-1">
                <Label for="map-pkg-en">{locale === 'ar' ? 'اسم الباقة (إنجليزي)' : 'Package Name (EN)'}</Label>
                <Input id="map-pkg-en" required bind:value={mapNewPkgNameEn} />
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div class="grid gap-1">
                <Label for="map-pkg-dv">{locale === 'ar' ? 'المدة' : 'Duration'}</Label>
                <Input id="map-pkg-dv" type="number" min="1" dir="ltr" bind:value={mapNewPkgDurVal} />
              </div>
              <div class="grid gap-1">
                <Label for="map-pkg-du">{locale === 'ar' ? 'الوحدة' : 'Unit'}</Label>
                <select id="map-pkg-du" class="flex h-9 w-full rounded-md border border-input bg-background px-2 text-xs" bind:value={mapNewPkgDurUnit}>
                  <option value="">{locale === 'ar' ? 'بدون' : 'None'}</option>
                  <option value="day">{locale === 'ar' ? 'أيام' : 'Days'}</option>
                  <option value="month">{locale === 'ar' ? 'أشهر' : 'Months'}</option>
                  <option value="year">{locale === 'ar' ? 'سنوات' : 'Years'}</option>
                </select>
              </div>
            </div>
          </div>
        {/if}

        <div class="grid grid-cols-2 gap-3">
          <div class="grid gap-1">
            <Label for="map-role">{locale === 'ar' ? 'دور المورد' : 'Supplier Link Role'}</Label>
            <select id="map-role" class="flex h-9 w-full rounded-md border border-input bg-background px-2 text-xs" bind:value={mapRole}>
              <option value="primary">{linkRoleLabel('primary', locale)}</option>
              <option value="backup">{linkRoleLabel('backup', locale)}</option>
              <option value="alternative">{linkRoleLabel('alternative', locale)}</option>
            </select>
          </div>
          <div class="grid gap-1">
            <Label for="map-pri">{locale === 'ar' ? 'الأولوية' : 'Priority'}</Label>
            <Input id="map-pri" type="number" min="0" dir="ltr" bind:value={mapPriority} />
          </div>
        </div>

        <div class="flex justify-end gap-2">
          <Button type="button" variant="outline" onclick={() => (mapSheetOpen = false)}>{tr(m.dashboard_cancel)}</Button>
          <Button type="submit" disabled={savingMap || (mapMode === 'link_existing' && !mapExistingProductId)}>
            <CheckCircle2 size={13} />
            {savingMap ? '...' : (locale === 'ar' ? 'تأكيد الربط بالكتالوج' : 'Confirm Catalog Mapping')}
          </Button>
        </div>
      </form>
    {/if}
  </SheetContent>
</Sheet>

<OfferDetailSheet
  bind:open={detailOpen}
  item={detailOffer}
  account={detailOffer ? (accounts.find((a) => a.id === detailOffer?.offer.supplier_account_id) ?? null) : null}
  {locale}
  {darkTheme}
  onCurate={(item) => void openMapOfferSheet(item)}
/>
