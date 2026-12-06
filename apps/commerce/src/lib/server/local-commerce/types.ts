import type { AuditEvent } from '@mulverse/sdk';
import type {
  ActivationMode,
  CanonicalPackageRecord,
  CanonicalProductRecord,
  DurationUnit,
  FxRateRecord,
  OfferClassification,
  PackageSupplierLinkRecord,
  PricingRuleRecord,
  PublishedSnapshotRecord,
  StockKind,
  SupplierAccountSummary,
  SupplierAuthMode,
  SupplierKind,
  SupplierOfferRecord,
} from '#lib/commerce-sdk/index.js';

export type LocalWarrantyKind = 'full' | 'limited' | 'replacement' | 'none';

export type LocalOfferCategory =
  | 'standard'
  | 'api'
  | 'combo'
  | 'supplier_discount'
  | 'bulk_discount'
  | 'excluded';

export type BulkDiscountTier = {
  minQuantity: number;
  unitPrice?: number;
  discountPercent?: number;
  bonusUnits?: number;
  label?: string;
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
  warrantyKind: LocalWarrantyKind;
  warrantyDays: number | null;
  warrantyLabelAr: string;
  warrantyLabelEn: string;
  stockState: 'in_stock' | 'low_stock' | 'on_demand' | 'out_of_stock';
  bulkDiscounts: BulkDiscountTier[];
  hasSupplierDiscount: boolean;
  supplierDiscountPercent: number | null;
  isDeal: boolean;
  dealBadgeAr: string | null;
  dealBadgeEn: string | null;
  excludedReason: string | null;
};

export type LaunchCampaignConfig = {
  enabled: boolean;
  nameAr: string;
  nameEn: string;
  /** Wholesale USD threshold separating small-ticket (<= threshold) and large-ticket (> threshold) official markups */
  smallTicketThresholdUsd: number;
  /** Official retail markup (%) for small-ticket items (wholesale <= threshold, default 35%) */
  smallTicketOfficialMarkupPercent: number;
  /** Official retail markup (%) for large-ticket items (wholesale > threshold, default 25%) */
  largeTicketOfficialMarkupPercent: number;
  /** Legacy/fallback official markup (%) kept in sync with largeTicketOfficialMarkupPercent */
  officialMarkupPercent: number;
  /** Active launch promo markup (%) applied to ALL products while campaign is enabled (default 10%) */
  launchMarkupPercent: number;
  defaultExtraFeePercent: number;
  defaultExtraFeeFixedYer: number;
  minNetProfitYer: number;
  roundingStepYer: number;
  roundingStepUsd: number;
  productOverrides: Record<
    string,
    {
      officialMarkupPercent?: number;
      launchMarkupPercent?: number;
      campaignEnabled?: boolean;
      extraFeeFixedYer?: number;
      profitMode?: 'percent' | 'fixed';
      fixedProfitYer?: number;
    }
  >;
  updatedAt: string;
};

export type LocalPriceQuote = {
  wholesaleOriginal: number;
  wholesaleCurrency: string;
  fxToUsd: number;
  usdToYer: number;
  sarToYer: number;
  fxToYer: number;
  baseCostUsd: number;
  baseCostYer: number;
  extraExpensesUsd: number;
  extraExpensesYer: number;
  landedCostUsd: number;
  landedCostYer: number;
  pricingTier: 'small' | 'large';
  officialMarkupPercent: number;
  activeMarkupPercent: number;
  launchCampaignActive: boolean;
  officialPriceYer: number;
  officialPriceSar: number;
  officialPriceUsd: number;
  sellPriceYer: number;
  sellPriceSar: number;
  sellPriceUsd: number;
  netProfitYer: number;
  netProfitUsd: number;
  actualMarginPercent: number;
  savingsPercent: number;
  minProfitGuardApplied: boolean;
  isLossWarning: boolean;
};

export type LocalSupplierOfferItem = {
  offer: SupplierOfferRecord;
  supplierAccountLabel: string;
  supplierKind: SupplierKind;
  sanitized: SanitizedOfferView;
};

export type LocalSupplierConfig = {
  id: string;
  supplierKind: SupplierKind;
  accountLabel: string;
  baseUrl: string;
  authMode: SupplierAuthMode;
  defaultCurrency: string;
  enabled: boolean;
  envKeyName: string;
  syncIntervalSecs: number;
  timeoutMs: number;
  lastSyncAt: string | null;
  lastSuccessAt: string | null;
  lastError: string | null;
  lastLatencyMs: number | null;
  walletBalance: string | null;
  walletCurrency: string | null;
  connectionStatus: SupplierAccountSummary['connection_status'];
  createdAt: string;
  updatedAt: string;
};

export type LocalApprovalSelection = {
  id: string;
  productSlug: string;
  packageSlug: string;
  primaryOfferId: string;
  backupOfferId: string | null;
  customNameAr?: string | null;
  customNameEn?: string | null;
  customDescriptionAr?: string | null;
  customDescriptionEn?: string | null;
  officialMarkupOverride?: number | null;
  launchMarkupOverride?: number | null;
  fixedSellPriceYer?: number | null;
  includeBulkDiscounts: boolean;
  approved: boolean;
  approvedAt: string;
  updatedAt: string;
};

export type LocalCommerceStoreData = {
  schemaVersion: number;
  accounts: LocalSupplierConfig[];
  offers: SupplierOfferRecord[];
  products: CanonicalProductRecord[];
  packages: CanonicalPackageRecord[];
  links: PackageSupplierLinkRecord[];
  fxRates: FxRateRecord[];
  pricingRules: PricingRuleRecord[];
  launchCampaign: LaunchCampaignConfig;
  approvals: LocalApprovalSelection[];
  publishedSnapshots: PublishedSnapshotRecord[];
  auditEvents: AuditEvent[];
  lastBootstrappedAt: string;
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
  productClassification?: OfferClassification;
  isExcluded?: boolean;
  exclusionReason?: string | null;
};

export type SupplierFetchResult = {
  ok: boolean;
  offers: RawFetchedSupplierOffer[];
  walletBalance: string | null;
  walletCurrency: string | null;
  latencyMs: number;
  pagesFetched: number;
  error?: string;
};
