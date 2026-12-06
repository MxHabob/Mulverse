// Local commerce domain & API types decoupled from @mulverse/sdk.
import type { AuditEvent } from "@mulverse/sdk";

export type ActivationMode = 'account' | 'slot' | 'account_upgrade' | 'license_key' | 'email_service' | 'token_topup' | 'manual' | 'instant_code' | 'unspecified';

export type AttachSupplierOfferData = {
    body: AttachSupplierOfferInput;
    path: {
        /**
         * Canonical package ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/packages/{id}/links';
};

export type AttachSupplierOfferInput = {
    is_active?: boolean | null;
    notes?: string | null;
    priority?: number | null;
    role: PackageSupplierLinkRole;
    supplier_offer_id: string;
};

export type AttachSupplierOfferResponse = AttachSupplierOfferResponses[keyof AttachSupplierOfferResponses];

export type AttachSupplierOfferResponses = {
    /**
     * Supplier offer linked to package with compatibility verified
     */
    201: PackageSupplierLinkRecord;
};

export type BlockedPackageDiagnostic = {
    package_id: string;
    package_slug: string;
    product_slug: string;
    reason: string;
};

export type CanonicalPackageRecord = {
    account_type?: string | null;
    activation_mode: ActivationMode;
    attributes?: Array<PackageAttributeDto>;
    canonical_product_id: string;
    created_at: string;
    credit_amount?: string | null;
    credit_currency?: string | null;
    delivery_mode?: string | null;
    description_ar?: string | null;
    description_en?: string | null;
    display_order: number;
    duration_unit?: null | DurationUnit;
    duration_value?: number | null;
    featured: boolean;
    field_policies?: {
        [key: string]: FieldSourcePolicy;
    };
    field_provenance?: {
        [key: string]: FieldProvenance;
    };
    id: string;
    is_visible: boolean;
    last_synced_at?: string | null;
    last_synced_from_offer_id?: string | null;
    manual_stock_kind?: null | StockKind;
    manual_stock_quantity?: number | null;
    max_quantity?: number | null;
    min_quantity?: number;
    name_ar: string;
    name_en: string;
    reliability_note_ar?: string | null;
    reliability_note_en?: string | null;
    slug: string;
    source_model?: null | ProductSourceModel;
    status: string;
    sync_status?: string;
    updated_at: string;
    warranty_days?: number | null;
    warranty_kind: string;
    warranty_label_ar?: string | null;
    warranty_label_en?: string | null;
};

export type CanonicalProductRecord = {
    aliases?: Array<string>;
    brand_slug?: string | null;
    category_id: string;
    created_at: string;
    description_ar: string;
    description_en: string;
    display_order: number;
    featured: boolean;
    field_policies?: {
        [key: string]: FieldSourcePolicy;
    };
    field_provenance?: {
        [key: string]: FieldProvenance;
    };
    id: string;
    image_url?: string | null;
    is_visible: boolean;
    metadata_json?: string | null;
    name_ar: string;
    name_en: string;
    product_classification: OfferClassification;
    slug: string;
    source_model?: ProductSourceModel;
    status: string;
    updated_at: string;
};

export type CatalogBrandMeta = {
    aliases: Array<string>;
    category_id: string;
    is_api_brand: boolean;
    name_ar: string;
    name_en: string;
    slug: string;
};

export type CatalogCategoryMeta = {
    id: string;
    kind: string;
    name_ar: string;
    name_en: string;
    order: number;
};

export type CatalogRegistryResponse = {
    brands: Array<CatalogBrandMeta>;
    categories: Array<CatalogCategoryMeta>;
};

export type CatalogSyncDiffSummary = {
    availability_changed_count: number;
    created_count: number;
    offers_available: number;
    offers_excluded: number;
    offers_total: number;
    price_changed_count: number;
    removed_count: number;
    restored_count: number;
};

export type CommerceOverviewDto = {
    active_fx_rates: number;
    active_pricing_rules: number;
    available_offers: number;
    enabled_accounts: number;
    excluded_offers: number;
    failing_accounts: number;
    healthy_accounts: number;
    mfa_required: boolean;
    published_at?: string | null;
    published_version?: number | null;
    rate_limited_accounts: number;
    recent_changes_count: number;
    sync_scheduler_enabled: boolean;
    total_accounts: number;
    total_offers: number;
    total_packages: number;
    total_products: number;
    user_mfa_enabled: boolean;
    vault_configured: boolean;
};

export type ComparePricingImpactData = {
    body: PricingImpactComparisonInput;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/pricing/compare';
};

export type ComparePricingImpactResponse = ComparePricingImpactResponses[keyof ComparePricingImpactResponses];

export type ComparePricingImpactResponses = {
    /**
     * Before/after catalog pricing impact preview
     */
    200: PricingImpactComparisonResult;
};

export type CreateCanonicalPackageInput = {
    account_type?: string | null;
    activation_mode: ActivationMode;
    attributes?: Array<PackageAttributeDto> | null;
    canonical_product_id: string;
    credit_amount?: string | null;
    credit_currency?: string | null;
    delivery_mode?: string | null;
    description_ar?: string | null;
    description_en?: string | null;
    display_order?: number | null;
    duration_unit?: null | DurationUnit;
    duration_value?: number | null;
    featured?: boolean | null;
    field_policies?: {
        [key: string]: FieldSourcePolicy;
    } | null;
    is_visible?: boolean | null;
    manual_stock_kind?: null | StockKind;
    manual_stock_quantity?: number | null;
    max_quantity?: number | null;
    min_quantity?: number | null;
    name_ar: string;
    name_en: string;
    reliability_note_ar?: string | null;
    reliability_note_en?: string | null;
    slug: string;
    source_model?: null | ProductSourceModel;
    status?: string | null;
    warranty_days?: number | null;
    warranty_kind?: string | null;
    warranty_label_ar?: string | null;
    warranty_label_en?: string | null;
};

export type CreateCanonicalProductInput = {
    aliases?: Array<string> | null;
    brand_slug?: string | null;
    category_id: string;
    description_ar: string;
    description_en: string;
    display_order?: number | null;
    featured?: boolean | null;
    field_policies?: {
        [key: string]: FieldSourcePolicy;
    } | null;
    image_url?: string | null;
    is_visible?: boolean | null;
    metadata_json?: string | null;
    name_ar: string;
    name_en: string;
    product_classification?: null | OfferClassification;
    slug: string;
    source_model?: null | ProductSourceModel;
    status?: string | null;
};

export type CreatePackageData = {
    body: CreateCanonicalPackageInput;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/packages';
};

export type CreatePackageResponse = CreatePackageResponses[keyof CreatePackageResponses];

export type CreatePackageResponses = {
    /**
     * Canonical package created
     */
    201: CanonicalPackageRecord;
};

export type CreateProductData = {
    body: CreateCanonicalProductInput;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/products';
};

export type CreateProductResponse = CreateProductResponses[keyof CreateProductResponses];

export type CreateProductResponses = {
    /**
     * Canonical product created in staging
     */
    201: CanonicalProductRecord;
};

export type CreateSupplierAccountData = {
    body: CreateSupplierAccountInput;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/accounts';
};

export type CreateSupplierAccountInput = {
    account_label: string;
    /**
     * Optional API key provided at creation time; encrypted at rest and never returned.
     */
    api_key?: string | null;
    base_url?: string | null;
    default_currency?: string | null;
    enabled?: boolean | null;
    supplier_kind: SupplierKind;
    sync_interval_secs?: number | null;
    timeout_ms?: number | null;
};

export type CreateSupplierAccountResponse = CreateSupplierAccountResponses[keyof CreateSupplierAccountResponses];

export type CreateSupplierAccountResponses = {
    /**
     * Supplier account created
     */
    201: SupplierAccountSummary;
};

export type DeleteFxRateData = {
    body?: never;
    path: {
        /**
         * FX rate ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/fx-rates/{id}';
};

export type DeleteFxRateResponse = DeleteFxRateResponses[keyof DeleteFxRateResponses];

export type DeleteFxRateResponses = {
    /**
     * FX rate removed
     */
    204: void;
};

export type DeletePackageData = {
    body?: never;
    path: {
        /**
         * Canonical package ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/packages/{id}';
};

export type DeletePackageResponse = DeletePackageResponses[keyof DeletePackageResponses];

export type DeletePackageResponses = {
    /**
     * Canonical package deleted
     */
    204: void;
};

export type DeletePricingRuleData = {
    body?: never;
    path: {
        /**
         * Pricing rule ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/pricing-rules/{id}';
};

export type DeletePricingRuleResponse = DeletePricingRuleResponses[keyof DeletePricingRuleResponses];

export type DeletePricingRuleResponses = {
    /**
     * Pricing rule removed
     */
    204: void;
};

export type DeleteProductData = {
    body?: never;
    path: {
        /**
         * Canonical product ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/products/{id}';
};

export type DeleteProductResponse = DeleteProductResponses[keyof DeleteProductResponses];

export type DeleteProductResponses = {
    /**
     * Canonical product deleted
     */
    204: void;
};

export type DeleteSupplierAccountData = {
    body?: never;
    path: {
        /**
         * Supplier account ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/accounts/{id}';
};

export type DeleteSupplierAccountResponse = DeleteSupplierAccountResponses[keyof DeleteSupplierAccountResponses];

export type DeleteSupplierAccountResponses = {
    /**
     * Supplier account deleted
     */
    204: void;
};

export type DetachSupplierLinkData = {
    body?: never;
    path: {
        /**
         * Package supplier link ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/links/{id}';
};

export type DetachSupplierLinkResponse = DetachSupplierLinkResponses[keyof DetachSupplierLinkResponses];

export type DetachSupplierLinkResponses = {
    /**
     * Supplier link removed
     */
    204: void;
};

export type DurationUnit = 'day' | 'month' | 'year';

export type FieldProvenance = {
    last_synced_at?: string | null;
    locked_at?: string | null;
    locked_by?: string | null;
    policy: FieldSourcePolicy;
    source_offer_id?: string | null;
    source_supplier_account_id?: string | null;
    source_supplier_kind?: null | SupplierKind;
    sync_status: string;
};

export type FieldSourcePolicy = 'mulverse_managed' | 'supplier_managed' | 'derived' | 'manual_locked';

export type FxRateHistoryRecord = {
    changed_by?: string | null;
    effective_at: string;
    from_currency: string;
    fx_rate_id: string;
    id: string;
    is_active: boolean;
    new_rate: string;
    notes?: string | null;
    previous_rate?: string | null;
    recorded_at: string;
    to_currency: string;
};

export type FxRateRecord = {
    created_at: string;
    effective_at: string;
    from_currency: string;
    id: string;
    is_active: boolean;
    notes?: string | null;
    rate: string;
    to_currency: string;
    updated_at: string;
    updated_by?: string | null;
};

export type GetBrandRegistryData = {
    body?: never;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/brands';
};

export type GetBrandRegistryResponse = GetBrandRegistryResponses[keyof GetBrandRegistryResponses];

export type GetBrandRegistryResponses = {
    /**
     * Verified Mulverse category and brand registry
     */
    200: CatalogRegistryResponse;
};

export type GetCommerceOverviewData = {
    body?: never;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/overview';
};

export type GetCommerceOverviewResponse = GetCommerceOverviewResponses[keyof GetCommerceOverviewResponses];

export type GetCommerceOverviewResponses = {
    /**
     * Commerce Console operational and catalog overview
     */
    200: CommerceOverviewDto;
};

export type GetOfferMappingSuggestionsData = {
    body?: never;
    path: {
        /**
         * Supplier offer ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/offers/{id}/mapping-suggestions';
};

export type GetOfferMappingSuggestionsResponse = GetOfferMappingSuggestionsResponses[keyof GetOfferMappingSuggestionsResponses];

export type GetOfferMappingSuggestionsResponses = {
    /**
     * Duplicate-safe mapping suggestions against existing Mulverse products
     */
    200: OfferMappingSuggestionsDto;
};

export type GetWorkspaceCatalogData = {
    body?: never;
    path?: never;
    query?: {
        display_currency?: string;
    };
    url: '/api/v1/admin/commerce/workspace';
};

export type GetWorkspaceCatalogResponse = GetWorkspaceCatalogResponses[keyof GetWorkspaceCatalogResponses];

export type GetWorkspaceCatalogResponses = {
    /**
     * Canonical products, packages, linked offers, and pricing preview
     */
    200: Array<WorkspaceProductDto>;
};

export type ImportStorefrontCatalogData = {
    body?: never;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/catalog/import-storefront';
};

export type ImportStorefrontCatalogResponse = ImportStorefrontCatalogResponses[keyof ImportStorefrontCatalogResponses];

export type ImportStorefrontCatalogResponses = {
    /**
     * Idempotently imports existing Mulverse storefront products without overwriting edits
     */
    200: ImportStorefrontCatalogResult;
};

export type ImportStorefrontCatalogResult = {
    imported_count: number;
    skipped_existing_count: number;
    total_storefront_products: number;
};

export type ListAccountSnapshotsData = {
    body?: never;
    path: {
        /**
         * Supplier account ID
         */
        id: string;
    };
    query?: {
        limit?: number;
    };
    url: '/api/v1/admin/commerce/accounts/{id}/snapshots';
};

export type ListAccountSnapshotsResponse = ListAccountSnapshotsResponses[keyof ListAccountSnapshotsResponses];

export type ListAccountSnapshotsResponses = {
    /**
     * Recent immutable sync snapshot summaries
     */
    200: Array<SupplierSnapshotSummaryDto>;
};

export type ListCommerceAuditData = {
    body?: never;
    path?: never;
    query?: {
        limit?: number;
    };
    url: '/api/v1/admin/commerce/audit';
};

export type ListCommerceAuditResponse = ListCommerceAuditResponses[keyof ListCommerceAuditResponses];

export type ListCommerceAuditResponses = {
    /**
     * Recent Commerce Console audit events
     */
    200: Array<AuditEvent>;
};

export type ListFxRateHistoryData = {
    body?: never;
    path?: never;
    query?: {
        limit?: number;
    };
    url: '/api/v1/admin/commerce/fx-rates/history';
};

export type ListFxRateHistoryResponse = ListFxRateHistoryResponses[keyof ListFxRateHistoryResponses];

export type ListFxRateHistoryResponses = {
    /**
     * Historical FX rate change log with effective timestamps
     */
    200: Array<FxRateHistoryRecord>;
};

export type ListFxRatesData = {
    body?: never;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/fx-rates';
};

export type ListFxRatesResponse = ListFxRatesResponses[keyof ListFxRatesResponses];

export type ListFxRatesResponses = {
    /**
     * Configured FX conversion rates
     */
    200: Array<FxRateRecord>;
};

export type ListOfferChangesData = {
    body?: never;
    path?: never;
    query?: {
        account_id?: string;
        limit?: number;
    };
    url: '/api/v1/admin/commerce/offer-changes';
};

export type ListOfferChangesResponse = ListOfferChangesResponses[keyof ListOfferChangesResponses];

export type ListOfferChangesResponses = {
    /**
     * Historical supplier price and availability change feed
     */
    200: Array<SupplierOfferChangeRecord>;
};

export type ListOffersData = {
    body?: never;
    path?: never;
    query?: {
        account_id?: string;
        include_excluded?: boolean;
        classification?: OfferClassification;
        search?: string;
        limit?: number;
    };
    url: '/api/v1/admin/commerce/offers';
};

export type ListOffersResponse = ListOffersResponses[keyof ListOffersResponses];

export type ListOffersResponses = {
    /**
     * Normalized supplier offers with brand suggestions
     */
    200: Array<SupplierOfferAdminDto>;
};

export type ListPricingRulesData = {
    body?: never;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/pricing-rules';
};

export type ListPricingRulesResponse = ListPricingRulesResponses[keyof ListPricingRulesResponses];

export type ListPricingRulesResponses = {
    /**
     * Hierarchical pricing rules
     */
    200: Array<PricingRuleRecord>;
};

export type ListPublishHistoryData = {
    body?: never;
    path?: never;
    query?: {
        limit?: number;
    };
    url: '/api/v1/admin/commerce/publish/history';
};

export type ListPublishHistoryResponse = ListPublishHistoryResponses[keyof ListPublishHistoryResponses];

export type ListPublishHistoryResponses = {
    /**
     * Immutable storefront publish snapshot versions
     */
    200: Array<PublishedSnapshotRecord>;
};

export type ListSupplierAccountsData = {
    body?: never;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/accounts';
};

export type ListSupplierAccountsResponse = ListSupplierAccountsResponses[keyof ListSupplierAccountsResponses];

export type ListSupplierAccountsResponses = {
    /**
     * Configured supplier accounts (secrets omitted)
     */
    200: Array<SupplierAccountSummary>;
};

export type ListSupplierKindsData = {
    body?: never;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/suppliers/kinds';
};

export type ListSupplierKindsResponse = ListSupplierKindsResponses[keyof ListSupplierKindsResponses];

export type ListSupplierKindsResponses = {
    /**
     * Supported documented supplier adapter kinds
     */
    200: Array<SupplierKindMetaDto>;
};

export type MapOfferMode = 'link_existing' | 'create_product';

export type MapOfferToCatalogData = {
    body: MapOfferToCatalogInput;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/catalog/map-offer';
};

export type MapOfferToCatalogInput = {
    existing_package_id?: string | null;
    existing_product_id?: string | null;
    mode: MapOfferMode;
    new_package?: null | CreateCanonicalPackageInput;
    new_product?: null | CreateCanonicalProductInput;
    notes?: string | null;
    priority?: number | null;
    role: PackageSupplierLinkRole;
    supplier_offer_id: string;
};

export type MapOfferToCatalogResponse = MapOfferToCatalogResponses[keyof MapOfferToCatalogResponses];

export type MapOfferToCatalogResponses = {
    /**
     * Supplier offer reviewed and mapped into canonical catalog
     */
    201: MapOfferToCatalogResult;
};

export type MapOfferToCatalogResult = {
    link: PackageSupplierLinkRecord;
    package: CanonicalPackageRecord;
    product: CanonicalProductRecord;
};

export type OfferChangeKind = 'created' | 'price_changed' | 'availability_changed' | 'price_and_availability_changed' | 'removed' | 'restored';

/**
 * Product distribution classification separating regular digital goods, official credits,
 * intermediate API proxy/token services, and automatically excluded items.
 */
export type OfferClassification = 'standard_digital' | 'official_credit' | 'api_proxy_service' | 'excluded_social_boost' | 'excluded_test_item';

export type OfferMappingCandidateProductDto = {
    brand_slug?: string | null;
    category_id: string;
    compatible_packages: Array<CanonicalPackageRecord>;
    match_reason: string;
    name_ar: string;
    name_en: string;
    product_id: string;
    score: number;
    slug: string;
    source_model: ProductSourceModel;
};

export type OfferMappingSuggestionsDto = {
    candidates: Array<OfferMappingCandidateProductDto>;
    offer: SupplierOfferRecord;
    recommended_action: string;
    suggested_brand_slug?: string | null;
    supplier_account_label: string;
    supplier_kind: SupplierKind;
};

export type OperationalExpenseItem = {
    mode: OperationalExpenseMode;
    name: string;
    value: string;
};

export type OperationalExpenseLineItem = {
    amount: string;
    configured_value: string;
    mode: OperationalExpenseMode;
    name: string;
};

export type OperationalExpenseMode = 'fixed' | 'percent';

export type PackageAttributeDto = {
    id: string;
    label_ar: string;
    label_en: string;
    value_ar: string;
    value_en: string;
};

export type PackageSupplierLinkRecord = {
    canonical_package_id: string;
    created_at: string;
    id: string;
    is_active: boolean;
    notes?: string | null;
    priority: number;
    role: PackageSupplierLinkRole;
    supplier_offer_id: string;
    updated_at: string;
};

export type PackageSupplierLinkRole = 'primary' | 'backup' | 'alternative';

export type PreviewPublishDiffData = {
    body?: never;
    path?: never;
    query?: {
        display_currency?: string;
    };
    url: '/api/v1/admin/commerce/publish/preview';
};

export type PreviewPublishDiffResponse = PreviewPublishDiffResponses[keyof PreviewPublishDiffResponses];

export type PreviewPublishDiffResponses = {
    /**
     * Non-destructive staged vs active catalog diff and blocked diagnostics
     */
    200: PublishPreviewResult;
};

export type PriceCalculationBreakdown = {
    actual_margin_percent: string;
    actual_markup_percent: string;
    applied_rule_id?: string | null;
    applied_scope_target_id: string;
    applied_scope_type: PricingScopeType;
    base_cost_display: string;
    display_currency: string;
    fixed_expense: string;
    fx_rate_effective_at?: string | null;
    fx_rate_id?: string | null;
    fx_rate_used: string;
    fx_resolution_kind: string;
    is_loss_warning: boolean;
    is_manual_fixed_price: boolean;
    landed_cost: string;
    min_profit_guard_applied: boolean;
    net_profit: string;
    other_expenses_amount?: string;
    other_expenses_breakdown?: Array<OperationalExpenseLineItem>;
    payment_fee_amount?: string;
    percent_expense_amount: string;
    pre_rounding_price: string;
    price_per: number;
    profit_mode: ProfitMode;
    quantity: number;
    raw_profit_before_guard: string;
    rounding_applied: boolean;
    sell_price: string;
    total_expenses?: string;
    transfer_fee_amount: string;
    unit_wholesale_cost: string;
    warranty_reserve_amount: string;
    wholesale_cost_original: string;
    wholesale_currency: string;
};

export type PriceSimulationInput = {
    canonical_package_id?: string | null;
    canonical_product_id?: string | null;
    category_id?: string | null;
    display_currency: string;
    price_per?: number | null;
    quantity?: number | null;
    rule_override?: null | UpsertPricingRuleInput;
    supplier_kind?: null | SupplierKind;
    supplier_offer_id?: string | null;
    wholesale_cost?: string | null;
    wholesale_currency?: string | null;
};

export type PricingImpactComparisonInput = {
    candidate_fx_rate?: null | UpsertFxRateInput;
    candidate_rule?: null | UpsertPricingRuleInput;
    display_currency: string;
};

export type PricingImpactComparisonResult = {
    changed_packages: number;
    display_currency: string;
    loss_warnings_after: number;
    rows: Array<PricingImpactRowDto>;
    total_packages: number;
};

export type PricingImpactRowDto = {
    after?: null | PriceCalculationBreakdown;
    after_error?: string | null;
    before?: null | PriceCalculationBreakdown;
    before_error?: string | null;
    package_id: string;
    package_name_ar: string;
    package_name_en: string;
    package_slug: string;
    price_delta?: string | null;
    product_id: string;
    product_name_ar: string;
    product_name_en: string;
    product_slug: string;
    profit_delta?: string | null;
};

export type PricingRoundingMode = 'round' | 'ceil' | 'floor';

export type PricingRuleRecord = {
    created_at: string;
    created_by?: string | null;
    display_currency: string;
    enabled: boolean;
    fixed_expense?: string | null;
    fixed_sell_currency?: string | null;
    fixed_sell_price?: string | null;
    id: string;
    min_profit?: string | null;
    operational_expenses?: Array<OperationalExpenseItem>;
    payment_fee_percent?: string | null;
    percent_expense?: string | null;
    priority: number;
    profit_fixed?: string | null;
    profit_mode: ProfitMode;
    profit_value?: string | null;
    rounding_mode?: null | PricingRoundingMode;
    rounding_step?: string | null;
    scope_target_id: string;
    scope_type: PricingScopeType;
    transfer_fee_percent?: string | null;
    updated_at: string;
    updated_by?: string | null;
    warranty_reserve_percent?: string | null;
};

export type PricingScopeType = 'manual' | 'package' | 'product' | 'offer' | 'category' | 'supplier' | 'tier' | 'global';

export type ProductSourceModel = 'manual' | 'supplier_backed' | 'hybrid';

export type ProfitMode = 'markup' | 'margin' | 'fixed' | 'percent_plus_fixed';

export type PublicStoreCategoryDto = {
    id: string;
    kind: string;
    name_ar: string;
    name_en: string;
    order: number;
};

/**
 * Sanitized customer-facing public storefront package DTO (zero supplier, cost, or profit fields).
 */
export type PublicStorePackageDto = {
    account_type?: string | null;
    activation_mode: ActivationMode;
    attributes?: Array<PackageAttributeDto>;
    available: boolean;
    available_quantity?: number | null;
    credit_amount?: string | null;
    credit_currency?: string | null;
    delivery_mode?: string | null;
    description_ar?: string | null;
    description_en?: string | null;
    display_order: number;
    duration_unit?: null | DurationUnit;
    duration_value?: number | null;
    featured: boolean;
    id: string;
    max_quantity?: number | null;
    min_quantity?: number;
    name_ar: string;
    name_en: string;
    price_amount: string;
    price_currency: string;
    reliability_note_ar?: string | null;
    reliability_note_en?: string | null;
    slug: string;
    stock_kind?: null | StockKind;
    stock_state: string;
    warranty_days?: number | null;
    warranty_kind: string;
    warranty_label_ar?: string | null;
    warranty_label_en?: string | null;
};

export type PublicStoreProductDto = {
    aliases?: Array<string>;
    brand_slug?: string | null;
    category_id: string;
    description_ar: string;
    description_en: string;
    display_order: number;
    featured: boolean;
    id: string;
    image_url?: string | null;
    name_ar: string;
    name_en: string;
    packages: Array<PublicStorePackageDto>;
    product_classification: OfferClassification;
    slug: string;
};

export type PublishCatalogData = {
    body: PublishCatalogRequest;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/publish';
};

export type PublishCatalogRequest = {
    display_currency?: string | null;
    notes?: string | null;
};

export type PublishCatalogResponse = PublishCatalogResponses[keyof PublishCatalogResponses];

export type PublishCatalogResponses = {
    /**
     * Approved snapshot published live
     */
    201: PublishedSnapshotRecord;
};

export type PublishPackageDiffItem = {
    change: string;
    currency: string;
    new_price?: string | null;
    package_slug: string;
    previous_price?: string | null;
    product_slug: string;
};

export type PublishPreviewResult = {
    active_version?: number | null;
    blocked_packages: Array<BlockedPackageDiagnostic>;
    changes: Array<PublishPackageDiffItem>;
    draft_catalog: PublishedStoreCatalogDto;
    next_version: number;
    ready_packages_count: number;
    ready_products_count: number;
};

export type PublishedSnapshotRecord = {
    catalog_payload_json: string;
    diff_summary_json?: string | null;
    id: string;
    is_active: boolean;
    notes?: string | null;
    pricing_snapshot_json?: string | null;
    published_at: string;
    published_by: string;
    rolled_back_from_version?: number | null;
    status: string;
    version: number;
};

export type PublishedStoreCatalogDto = {
    available: boolean;
    categories: Array<PublicStoreCategoryDto>;
    products: Array<PublicStoreProductDto>;
    published_at?: string | null;
    snapshot_version?: number | null;
};

export type ResetSupplierCooldownData = {
    body?: never;
    path: {
        /**
         * Supplier account ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/accounts/{id}/reset-cooldown';
};

export type ResetSupplierCooldownResponse = ResetSupplierCooldownResponses[keyof ResetSupplierCooldownResponses];

export type ResetSupplierCooldownResponses = {
    /**
     * Supplier rate limit cooldown cleared
     */
    200: SupplierAccountSummary;
};

export type RetryFailedSyncsData = {
    body?: never;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/maintenance/retry-failed';
};

export type RetryFailedSyncsResponse = RetryFailedSyncsResponses[keyof RetryFailedSyncsResponses];

export type RetryFailedSyncsResponses = {
    /**
     * Results of retrying enabled non-healthy supplier accounts
     */
    200: Array<SyncAccountResult>;
};

export type RevokeSupplierKeyData = {
    body?: never;
    path: {
        /**
         * Supplier account ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/accounts/{id}/revoke-key';
};

export type RevokeSupplierKeyResponse = RevokeSupplierKeyResponses[keyof RevokeSupplierKeyResponses];

export type RevokeSupplierKeyResponses = {
    /**
     * Supplier API key revoked
     */
    200: SupplierAccountSummary;
};

export type RollbackCatalogData = {
    body: RollbackCatalogRequest;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/rollback';
};

export type RollbackCatalogRequest = {
    notes?: string | null;
    version: number;
};

export type RollbackCatalogResponse = RollbackCatalogResponses[keyof RollbackCatalogResponses];

export type RollbackCatalogResponses = {
    /**
     * New snapshot created from prior immutable version
     */
    200: PublishedSnapshotRecord;
};

export type RotateSupplierKeyData = {
    body: RotateSupplierSecretInput;
    path: {
        /**
         * Supplier account ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/accounts/{id}/rotate-key';
};

export type RotateSupplierKeyResponse = RotateSupplierKeyResponses[keyof RotateSupplierKeyResponses];

export type RotateSupplierKeyResponses = {
    /**
     * Supplier API key encrypted and rotated
     */
    200: SupplierAccountSummary;
};

export type RotateSupplierSecretInput = {
    api_key: string;
    enable?: boolean | null;
};

export type SimulatePriceData = {
    body: PriceSimulationInput;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/pricing/simulate';
};

export type SimulatePriceResponse = SimulatePriceResponses[keyof SimulatePriceResponses];

export type SimulatePriceResponses = {
    /**
     * Detailed decimal pricing breakdown
     */
    200: PriceCalculationBreakdown;
};

export type StockKind = 'finite' | 'unlimited' | 'on_demand' | 'removed';

/**
 * Safe admin-facing representation of a supplier account (never contains secrets or ciphertext).
 */
export type SupplierAccountSummary = {
    account_label: string;
    api_key_hint?: string | null;
    auth_mode: SupplierAuthMode;
    available_product_count: number;
    base_url: string;
    connection_status: SupplierConnectionStatus;
    created_at: string;
    default_currency: string;
    enabled: boolean;
    encryption_key_version: number;
    excluded_product_count: number;
    finite_stock_total: number;
    has_api_key: boolean;
    id: string;
    last_error?: string | null;
    last_latency_ms?: number | null;
    last_success_at?: string | null;
    last_sync_at?: string | null;
    non_finite_available_count: number;
    offer_currencies: Array<string>;
    product_count: number;
    rate_limit_until?: string | null;
    supplier_kind: SupplierKind;
    sync_interval_secs: number;
    timeout_ms: number;
    updated_at: string;
    wallet_balance?: string | null;
    wallet_currency?: string | null;
};

/**
 * Strictly header-based credential transport (query-string key transport is prohibited).
 */
export type SupplierAuthMode = 'header_x_buyer_key' | 'header_x_reseller_key' | 'header_x_api_key' | 'header_bearer' | 'header_bearer_or_x_api_key';

export type SupplierConnectionStatus = 'unconfigured' | 'healthy' | 'degraded' | 'rate_limited' | 'error';

/**
 * Supported digital-product supplier adapters / families.
 */
export type SupplierKind = 'canboso' | 'store_bat' | 'sajid_official' | 'pai_world' | 'scoopy' | 'no_blok' | 'prod_seller' | 'ai_toolify_studio' | 'digi_key_hub' | 'resell_with_me';

export type SupplierKindMetaDto = {
    default_auth_mode: SupplierAuthMode;
    default_base_url: string;
    display_name: string;
    supplier_kind: SupplierKind;
};

export type SupplierOfferAdminDto = {
    offer: SupplierOfferRecord;
    suggested_brand_slug?: string | null;
    supplier_account_label: string;
    supplier_kind: SupplierKind;
};

export type SupplierOfferChangeRecord = {
    change_kind: OfferChangeKind;
    currency: string;
    detected_at: string;
    external_product_id: string;
    id: string;
    new_available?: boolean | null;
    new_cost?: string | null;
    new_stock_quantity?: number | null;
    previous_available?: boolean | null;
    previous_cost?: string | null;
    previous_stock_quantity?: number | null;
    snapshot_id: string;
    supplier_account_id: string;
    supplier_offer_id: string;
};

export type SupplierOfferRecord = {
    activation_mode: ActivationMode;
    category_hint?: string | null;
    delivery_mode?: string | null;
    description?: string | null;
    duration_unit?: null | DurationUnit;
    duration_value?: number | null;
    exclusion_reason?: string | null;
    external_product_id: string;
    first_seen_at: string;
    id: string;
    is_available: boolean;
    is_excluded: boolean;
    last_seen_at: string;
    max_quantity?: number | null;
    min_quantity: number;
    name: string;
    price_per: number;
    product_classification: OfferClassification;
    promotions_json?: string | null;
    raw_metadata_json?: string | null;
    reference_retail_price?: string | null;
    requirements_json?: string | null;
    stock_kind: StockKind;
    stock_quantity?: number | null;
    supplier_account_id: string;
    warranty_days?: number | null;
    warranty_kind?: string | null;
    warranty_summary?: string | null;
    wholesale_cost: string;
    wholesale_currency: string;
};

export type SupplierSnapshotSummaryDto = {
    error_message?: string | null;
    fetched_at: string;
    id: string;
    is_last_good: boolean;
    latency_ms?: number | null;
    payload_bytes: number;
    prices_updated_at?: string | null;
    product_count: number;
    status: string;
    supplier_account_id: string;
};

export type SyncAccountResult = {
    account_id: string;
    account_label: string;
    connection_status: SupplierConnectionStatus;
    diff?: null | CatalogSyncDiffSummary;
    error?: string | null;
    latency_ms?: number | null;
    pages_fetched: number;
    product_count?: number | null;
    rate_limit_until?: string | null;
    status: SyncOutcomeStatus;
    supplier_kind: SupplierKind;
    synced_at: string;
    wallet_balance?: string | null;
    wallet_currency?: string | null;
};

export type SyncAllSupplierAccountsData = {
    body?: never;
    path?: never;
    query?: {
        force?: boolean;
    };
    url: '/api/v1/admin/commerce/accounts/sync-all';
};

export type SyncAllSupplierAccountsResponse = SyncAllSupplierAccountsResponses[keyof SyncAllSupplierAccountsResponses];

export type SyncAllSupplierAccountsResponses = {
    /**
     * Read-only catalog sync across all enabled supplier accounts
     */
    200: Array<SyncAccountResult>;
};

export type SyncCanonicalFieldsResult = {
    fields_preserved_locked: number;
    fields_updated: number;
    packages_inspected: number;
    packages_updated: number;
    unavailable_sources: number;
};

export type SyncOutcomeStatus = 'synced_updated' | 'not_modified' | 'synced_degraded_balance' | 'rate_limited' | 'error' | 'skipped_disabled' | 'skipped_not_due';

export type SyncPackageFieldsData = {
    body?: never;
    path: {
        /**
         * Canonical package ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/packages/{id}/sync-fields';
};

export type SyncPackageFieldsResponse = SyncPackageFieldsResponses[keyof SyncPackageFieldsResponses];

export type SyncPackageFieldsResponses = {
    /**
     * Reconciled supplier-managed fields while preserving manual locks
     */
    200: SyncCanonicalFieldsResult;
};

export type SyncSupplierAccountData = {
    body?: never;
    path: {
        /**
         * Supplier account ID
         */
        id: string;
    };
    query?: {
        force?: boolean;
    };
    url: '/api/v1/admin/commerce/accounts/{id}/sync';
};

export type SyncSupplierAccountResponse = SyncSupplierAccountResponses[keyof SyncSupplierAccountResponses];

export type SyncSupplierAccountResponses = {
    /**
     * Read-only catalog & balance sync executed
     */
    200: SyncAccountResult;
};

export type TestSupplierConnectionData = {
    body: TestSupplierConnectionInput;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/accounts/test-connection';
};

/**
 * Non-persistent GET-only connectivity & contract check request (before saving or rotating an account).
 */
export type TestSupplierConnectionInput = {
    account_id?: string | null;
    /**
     * Optional raw key for testing before saving; never persisted, echoed, or logged.
     */
    api_key?: string | null;
    base_url?: string | null;
    supplier_kind: SupplierKind;
    timeout_ms?: number | null;
};

export type TestSupplierConnectionResponse = TestSupplierConnectionResponses[keyof TestSupplierConnectionResponses];

export type TestSupplierConnectionResponses = {
    /**
     * Non-persistent GET-only supplier connection test result
     */
    200: TestSupplierConnectionResult;
};

export type TestSupplierConnectionResult = {
    available_product_count: number;
    base_url: string;
    checked_at: string;
    connection_status: SupplierConnectionStatus;
    error?: string | null;
    excluded_product_count: number;
    finite_stock_total: number;
    latency_ms: number;
    non_finite_available_count: number;
    offer_currencies: Array<string>;
    ok: boolean;
    pages_fetched: number;
    product_count: number;
    rate_limit_until?: string | null;
    supplier_kind: SupplierKind;
    wallet_balance?: string | null;
    wallet_currency?: string | null;
};

export type UpdateCanonicalPackageInput = {
    account_type?: string | null;
    activation_mode?: null | ActivationMode;
    attributes?: Array<PackageAttributeDto> | null;
    credit_amount?: string | null;
    credit_currency?: string | null;
    delivery_mode?: string | null;
    description_ar?: string | null;
    description_en?: string | null;
    display_order?: number | null;
    duration_unit?: null | DurationUnit;
    duration_value?: number | null;
    featured?: boolean | null;
    field_policies?: {
        [key: string]: FieldSourcePolicy;
    } | null;
    is_visible?: boolean | null;
    lock_edited_fields?: boolean | null;
    manual_stock_kind?: null | StockKind;
    manual_stock_quantity?: number | null;
    max_quantity?: number | null;
    min_quantity?: number | null;
    name_ar?: string | null;
    name_en?: string | null;
    reliability_note_ar?: string | null;
    reliability_note_en?: string | null;
    source_model?: null | ProductSourceModel;
    status?: string | null;
    warranty_days?: number | null;
    warranty_kind?: string | null;
    warranty_label_ar?: string | null;
    warranty_label_en?: string | null;
};

export type UpdateCanonicalProductInput = {
    aliases?: Array<string> | null;
    brand_slug?: string | null;
    category_id?: string | null;
    description_ar?: string | null;
    description_en?: string | null;
    display_order?: number | null;
    featured?: boolean | null;
    field_policies?: {
        [key: string]: FieldSourcePolicy;
    } | null;
    image_url?: string | null;
    is_visible?: boolean | null;
    metadata_json?: string | null;
    name_ar?: string | null;
    name_en?: string | null;
    product_classification?: null | OfferClassification;
    source_model?: null | ProductSourceModel;
    status?: string | null;
};

export type UpdatePackageData = {
    body: UpdateCanonicalPackageInput;
    path: {
        /**
         * Canonical package ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/packages/{id}';
};

export type UpdatePackageResponse = UpdatePackageResponses[keyof UpdatePackageResponses];

export type UpdatePackageResponses = {
    /**
     * Canonical package updated
     */
    200: CanonicalPackageRecord;
};

export type UpdateProductData = {
    body: UpdateCanonicalProductInput;
    path: {
        /**
         * Canonical product ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/products/{id}';
};

export type UpdateProductResponse = UpdateProductResponses[keyof UpdateProductResponses];

export type UpdateProductResponses = {
    /**
     * Canonical product updated
     */
    200: CanonicalProductRecord;
};

export type UpdateSupplierAccountData = {
    body: UpdateSupplierAccountInput;
    path: {
        /**
         * Supplier account ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/accounts/{id}';
};

export type UpdateSupplierAccountInput = {
    account_label?: string | null;
    base_url?: string | null;
    default_currency?: string | null;
    enabled?: boolean | null;
    sync_interval_secs?: number | null;
    timeout_ms?: number | null;
};

export type UpdateSupplierAccountResponse = UpdateSupplierAccountResponses[keyof UpdateSupplierAccountResponses];

export type UpdateSupplierAccountResponses = {
    /**
     * Supplier account updated
     */
    200: SupplierAccountSummary;
};

export type UpdateSupplierLinkData = {
    body: UpdateSupplierLinkInput;
    path: {
        /**
         * Package supplier link ID
         */
        id: string;
    };
    query?: never;
    url: '/api/v1/admin/commerce/links/{id}';
};

export type UpdateSupplierLinkInput = {
    is_active?: boolean | null;
    notes?: string | null;
    priority?: number | null;
    role?: null | PackageSupplierLinkRole;
};

export type UpdateSupplierLinkResponse = UpdateSupplierLinkResponses[keyof UpdateSupplierLinkResponses];

export type UpdateSupplierLinkResponses = {
    /**
     * Package supplier link role or priority updated
     */
    200: PackageSupplierLinkRecord;
};

export type UpsertFxRateData = {
    body: UpsertFxRateInput;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/fx-rates';
};

export type UpsertFxRateInput = {
    effective_at?: string | null;
    from_currency: string;
    is_active?: boolean | null;
    notes?: string | null;
    rate: string;
    to_currency: string;
};

export type UpsertFxRateResponse = UpsertFxRateResponses[keyof UpsertFxRateResponses];

export type UpsertFxRateResponses = {
    /**
     * FX rate created or updated
     */
    200: FxRateRecord;
};

export type UpsertPricingRuleData = {
    body: UpsertPricingRuleInput;
    path?: never;
    query?: never;
    url: '/api/v1/admin/commerce/pricing-rules';
};

export type UpsertPricingRuleInput = {
    display_currency: string;
    enabled?: boolean | null;
    fixed_expense?: string | null;
    fixed_sell_currency?: string | null;
    fixed_sell_price?: string | null;
    min_profit?: string | null;
    operational_expenses?: Array<OperationalExpenseItem> | null;
    payment_fee_percent?: string | null;
    percent_expense?: string | null;
    priority?: number | null;
    profit_fixed?: string | null;
    profit_mode: ProfitMode;
    profit_value?: string | null;
    rounding_mode?: null | PricingRoundingMode;
    rounding_step?: string | null;
    scope_target_id: string;
    scope_type: PricingScopeType;
    transfer_fee_percent?: string | null;
    warranty_reserve_percent?: string | null;
};

export type UpsertPricingRuleResponse = UpsertPricingRuleResponses[keyof UpsertPricingRuleResponses];

export type UpsertPricingRuleResponses = {
    /**
     * Pricing rule created or updated
     */
    200: PricingRuleRecord;
};

export type WorkspaceLinkedOfferDto = {
    link: PackageSupplierLinkRecord;
    offer: SupplierOfferRecord;
    supplier_account_label: string;
    supplier_kind: SupplierKind;
};

export type WorkspacePackageDto = {
    linked_offers: Array<WorkspaceLinkedOfferDto>;
    package: CanonicalPackageRecord;
    pricing_error?: string | null;
    pricing_preview?: null | PriceCalculationBreakdown;
};

export type WorkspaceProductDto = {
    packages: Array<WorkspacePackageDto>;
    product: CanonicalProductRecord;
};
