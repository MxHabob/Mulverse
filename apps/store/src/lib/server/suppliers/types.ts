export type SupplierKind =
  | "canboso"
  | "sajid_official"
  | "pai_world"
  | "store_bat"
  | "scoopy"
  | "prod_seller"
  | "ai_toolify";

export type SupplierAuthMode =
  | "header_x_buyer_key"
  | "header_x_reseller_key"
  | "header_x_api_key"
  | "header_bearer"
  | "header_bearer_or_x_api_key";

export type ActivationMode =
  | "account"
  | "slot"
  | "account_upgrade"
  | "license_key"
  | "email_service"
  | "token_topup"
  | "manual"
  | "instant_code"
  | "unspecified";

export type DurationUnit = "hour" | "day" | "month" | "year";

export type StockKind = "finite" | "unlimited" | "on_demand" | "removed";

export type LocalWarrantyKind = "full" | "limited" | "replacement" | "none";

export type LocalOfferCategory =
  | "standard"
  | "api"
  | "combo"
  | "supplier_discount"
  | "bulk_discount"
  | "excluded";

export type BulkDiscountTier = {
  minQuantity: number;
  unitPrice?: number;
  discountPercent?: number;
  bonusUnits?: number;
  label?: string;
};

export type SupplierOfferRecord = {
  id: string;
  supplier_account_id: string;
  external_product_id: string;
  name: string;
  description?: string | null;
  category_hint?: string | null;
  wholesale_cost: string;
  wholesale_currency: string;
  reference_retail_price?: string | null;
  stock_kind: StockKind;
  stock_quantity?: number | null;
  is_available: boolean;
  duration_value?: number | null;
  duration_unit?: DurationUnit | null;
  warranty_kind?: string | null;
  warranty_days?: number | null;
  warranty_summary?: string | null;
  activation_mode: ActivationMode;
  delivery_mode?: string | null;
  price_per: number;
  min_quantity: number;
  max_quantity?: number | null;
  promotions_json?: string | null;
  raw_payload_json?: string | null;
  product_classification?: string | null;
  is_excluded: boolean;
  exclusion_reason?: string | null;
  provider_name?: string | null;
};

export type SanitizedOfferView = {
  matchedProductSlug: string | null;
  matchedCategoryId: string | null;
  isApiProduct: boolean;
  isCombo: boolean;
  comboBrands: string[];
  offerCategory: LocalOfferCategory;
  groupId: string | null;
  groupLabelAr: string | null;
  groupLabelEn: string | null;
  groupDescriptionAr: string | null;
  groupDescriptionEn: string | null;
  titleAr: string;
  titleEn: string;
  shortSummaryAr: string;
  shortSummaryEn: string;
  descriptionAr: string;
  descriptionEn: string;
  technicalHighlightsAr: string[];
  technicalHighlightsEn: string[];
  usageLimitAr: string | null;
  usageLimitEn: string | null;
  usageGuideAr: string;
  usageGuideEn: string;
  activationGuideAr: string;
  activationGuideEn: string;
  importantNoticeAr: string | null;
  importantNoticeEn: string | null;
  supportedModels: string[];
  accountType: string | null;
  accountTypeAr: string | null;
  activationMode: ActivationMode;
  durationValue: number | null;
  durationUnit: DurationUnit | null;
  creditAmount: number | null;
  creditCurrency: string | null;
  creditPeriod?: string | null;
  warrantyKind: LocalWarrantyKind;
  warrantyDays: number | null;
  warrantyLabelAr: string;
  warrantyLabelEn: string;
  stockState: "in_stock" | "low_stock" | "on_demand" | "out_of_stock";
  bulkDiscounts: BulkDiscountTier[];
  variantKey?: string | null;
  hasSupplierDiscount: boolean;
  supplierDiscountPercent: number | null;
  isDeal: boolean;
  isFreeTrial?: boolean;
  providerName?: string | null;
  contentSource?: "supplier" | "generated" | "editorial";
  dealBadgeAr: string | null;
  dealBadgeEn: string | null;
  excludedReason: string | null;
};

export type LiveSupplierAccount = {
  id: string;
  supplierKind: SupplierKind;
  accountLabel: string;
  baseUrl: string;
  authMode: SupplierAuthMode;
  defaultCurrency: string;
  envKeyName: string;
  fallbackEnvKeyName?: string;
};

export type RawFetchedSupplierOffer = {
  externalProductId: string;
  name: string;
  description: string | null;
  categoryHint: string | null;
  wholesaleCost: string;
  wholesaleCurrency: string;
  referenceRetailPrice: string | null;
  stockKind: StockKind;
  stockQuantity: number | null;
  isAvailable: boolean;
  durationValue: number | null;
  durationUnit: DurationUnit | null;
  warrantyKind: string | null;
  warrantyDays: number | null;
  warrantySummary: string | null;
  activationMode: ActivationMode;
  deliveryMode: string | null;
  pricePer: number;
  minQuantity: number;
  maxQuantity: number | null;
  promotionsJson: string | null;
  rawPayloadJson: string;
  isExcluded?: boolean;
  exclusionReason?: string | null;
};

export type SupplierFetchResult = {
  accountId: string;
  supplierKind: SupplierKind;
  ok: boolean;
  offers: RawFetchedSupplierOffer[];
  latencyMs: number;
  error?: string;
};

export type LivePricingConfig = {
  /** Wholesale/USDT-to-YER rate used to convert supplier costs into YER. */
  usdToYer: number;
  /** Customer-facing display USD-to-YER rate used to convert YER sell prices into USD. */
  displayUsdToYer: number;
  sarToYer: number;
  usdToSar: number;
  /** Operational/payment/FX/warranty reserve % added to wholesale cost. */
  opFeePercent: number;
  /** Fixed per-unit operational fee in YER. */
  opFeeFixedYer: number;
  /** Global multiplier on the progressive profit curve (1.0 = default). */
  profitScale: number;
  /** Minimum net profit floor in YER (protects small-ticket orders). */
  minNetProfitYer: number;
  /** Maximum net profit cap in YER per unit (0 = uncapped). */
  maxNetProfitYer: number;
  /** Launch/compare-at discount % shown above the fair sell price (0 disables). */
  launchDiscountPercent: number;
  vndPerUsd: number;
  rubPerUsd: number;
  aedPerUsd: number;
  eurPerUsd: number;
  gbpPerUsd: number;
};

export type LivePriceQuote = {
  usdToYer: number;
  displayUsdToYer: number;
  sarToYer: number;
  baseCostUsd: number;
  baseCostYer: number;
  /** True landed cost in YER (wholesale + operational/payment/FX reserve fees). */
  landedCostYer: number;
  /** Guaranteed minimum sell price in YER (landedCost + minNetProfit floor). */
  minFloorYer: number;
  /** Expected net profit in YER above landedCostYer. */
  netProfitYer: number;
  /** Expected net profit margin % of sellPriceYer. */
  netMarginPercent: number;
  pricingTier: "min-profit-floor" | "progressive" | "profit-cap";
  officialMarkupPercent: number;
  discountApplied: boolean;
  discountPercent: number;
  officialPriceYer: number;
  officialPriceSar: number;
  officialPriceUsd: number;
  sellPriceYer: number;
  sellPriceSar: number;
  sellPriceUsd: number;
};
