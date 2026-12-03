export type Locale = string;
export type Text = string | Readonly<Partial<Record<Locale, string>>>;

export type CategoryKind = "apps" | "api";

export type Category = {
  id: string;
  name: Text;
  description?: Text;
  accent: string;
  kind?: CategoryKind;
  order: number;
};

export type AppStatus = "active" | "coming-soon" | "draft";
export type SubscriptionStatus = "active" | "coming-soon" | "unavailable";
export type DurationUnit = "hour" | "day" | "month" | "year";

export type Duration = {
  value: number;
  unit: DurationUnit;
};

export type Price = {
  amount: number;
  currency: string;
};

export type WarrantyKind = "full" | "limited" | "none";

export type Warranty = {
  kind: WarrantyKind;
  duration?: Duration;
  label?: Text;
  notes?: Text;
};

export type Stock =
  | { kind: "limited"; quantity: number; lowStockThreshold?: number }
  | { kind: "unlimited" }
  | { kind: "available" }
  | { kind: "out-of-stock" };

export type StockState =
  | "in-stock"
  | "low-stock"
  | "unlimited"
  | "available"
  | "out-of-stock"
  | "unknown";

export type BulkDiscount =
  | { minQuantity: number; type: "percent"; value: number }
  | { minQuantity: number; type: "bonus-units"; value: number };

export type QuantityConstraints = {
  min?: number;
  max?: number;
  step?: number;
};

export type OfferGroup = {
  id: string;
  label: Text;
  description?: Text;
  order: number;
};

export type OfferBadgeKind = "vip" | "best-seller" | "popular" | "new";

export type DataOrigin = "confirmed" | "reference" | "sample";

export type SupplierOfferMeta = {
  provider: string;
  sku?: string;
  rawTitle?: string;
  /** Internal supplier cost in USD. Never displayed to storefront customers. */
  cost?: Price;
  stockCount?: number | "unlimited";
  bulkDiscounts?: readonly BulkDiscount[];
  warrantySummary?: string;
  notes?: Text;
};

export type FulfillmentPolicy = {
  activation?: Text;
  delivery?: Text;
  compensation?: Text;
};

export type Markdown = {
  format: "markdown";
  content: Text;
};

export type Attribute = {
  id: string;
  label: Text;
  value: Text;
};

export type Image = {
  id: string;
  src: string;
  alt: Text;
  width?: number;
  height?: number;
};

export type Assets = {
  logoSvg?: string;
  images?: readonly Image[];
};

export type Subscription = {
  id: string;
  name: Text;
  groupId?: string;
  duration?: Duration;
  price?: Price;
  compareAtPrice?: Price;
  creditValue?: Price;
  warranty?: Warranty;
  stock?: Stock;
  quantity?: QuantityConstraints;
  bulkDiscounts?: readonly BulkDiscount[];
  badges?: readonly OfferBadgeKind[];
  description?: Text;
  details?: Markdown;
  terms?: Markdown;
  attributes?: readonly Attribute[];
  assets?: Assets;
  features?: readonly Text[];
  fulfillment?: FulfillmentPolicy;
  /** Internal supplier metadata separated from commercial selling price. */
  supplier?: SupplierOfferMeta;
  status: SubscriptionStatus;
  featured?: boolean;
  dataOrigin?: DataOrigin;
  order: number;
};

export type Brand = {
  monogram: string;
  background: string;
  foreground: string;
};

export type App = {
  id: string;
  slug: string;
  aliases?: readonly string[];
  name: Text;
  description: Text;
  categoryId: string;
  status: AppStatus;
  brand: Brand;
  offerGroups?: readonly OfferGroup[];
  details?: Markdown;
  attributes?: readonly Attribute[];
  assets?: Assets;
  searchTerms: readonly string[];
  subscriptions: readonly Subscription[];
  featured?: boolean;
  order: number;
};

export type AppInfo = Omit<App, "subscriptions" | "assets">;

export type Catalog = {
  categories: readonly Category[];
  apps: readonly App[];
  isDemo?: boolean;
};

export type AppFilters = {
  categoryId?: string;
  query?: string;
  status?: AppStatus;
  featuredOnly?: boolean;
  includeDrafts?: boolean;
};

export type SubscriptionFilters = {
  appSlug?: string;
  status?: SubscriptionStatus;
  groupId?: string;
};

export type SubscriptionWithApp = Subscription & {
  appId: string;
  appSlug: string;
  appName: Text;
};

export type OfferCalculation = {
  quantity: number;
  currency: string;
  unitPrice: number;
  effectiveUnitPrice: number;
  subtotal: number;
  discountAmount: number;
  total: number;
  bonusUnits: number;
  appliedBulkDiscount?: BulkDiscount;
  compareAtSavingsPercent: number;
};

export type Issue = {
  code: string;
  path: string;
  message: string;
};

export type Logo = {
  format: "image/svg+xml";
  svg: string;
  dataUri: string;
  alt: string;
};

export type AppAssets = {
  logo: Logo;
  images: readonly Image[];
};
