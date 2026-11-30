export type Locale = string;
export type Text = string | Readonly<Partial<Record<Locale, string>>>;

export type Category = {
  id: string;
  name: Text;
  description?: Text;
  accent: string;
  order: number;
};

export type AppStatus = "active" | "coming-soon" | "draft";
export type SubscriptionStatus = "active" | "coming-soon" | "unavailable";
export type DurationUnit = "day" | "month" | "year";

export type Duration = {
  value: number;
  unit: DurationUnit;
};

export type Price = {
  amount: number;
  currency: string;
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
  duration?: Duration;
  price?: Price;
  compareAtPrice?: Price;
  description?: Text;
  details?: Markdown;
  terms?: Markdown;
  attributes?: readonly Attribute[];
  assets?: Assets;
  features?: readonly Text[];
  status: SubscriptionStatus;
  featured?: boolean;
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
  name: Text;
  description: Text;
  categoryId: string;
  status: AppStatus;
  brand: Brand;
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
};

export type SubscriptionWithApp = Subscription & {
  appId: string;
  appSlug: string;
  appName: Text;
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
