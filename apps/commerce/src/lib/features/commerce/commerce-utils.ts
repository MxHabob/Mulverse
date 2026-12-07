import type {
  ActivationMode,
  DurationUnit,
  FieldSourcePolicy,
  OfferChangeKind,
  OfferClassification,
  PackageSupplierLinkRole,
  PricingScopeType,
  ProductSourceModel,
  ProfitMode,
  StockKind,
  SupplierAuthMode,
  SupplierConnectionStatus,
  SupplierKind,
  SupplierOfferRecord,
} from "#lib/commerce-sdk/index.js";

export type Locale = "en" | "ar";

export type SupplierIdentity = {
  kind: SupplierKind;
  name: string;
  monogram: string;
  logoPath: string | null;
  accent: string;
  domain: string;
  regionHint: { en: string; ar: string };
  summary: { en: string; ar: string };
};

export const SUPPLIER_ORDER: SupplierKind[] = [
  "canboso",
  "store_bat",
  "sajid_official",
  "pai_world",
  "scoopy",
  "no_blok",
  "prod_seller",
  "ai_toolify_studio",
  "digi_key_hub",
  "resell_with_me",
];

export const SUPPLIER_IDENTITIES: Record<SupplierKind, SupplierIdentity> = {
  canboso: {
    kind: "canboso",
    name: "Canboso",
    monogram: "CB",
    logoPath: "/suppliers/canboso.png",
    accent: "#0ea5e9",
    domain: "canboso.com",
    regionHint: { en: "Global · Multi-Account", ar: "عالمي · متعدد الحسابات" },
    summary: {
      en: "High-volume Telegram reseller network supporting independent multi-currency buyer accounts.",
      ar: "شبكة موزعين عالية الكثافة تدعم حسابات شراء مستقلة بعملات متعددة.",
    },
  },
  store_bat: {
    kind: "store_bat",
    name: "StoreBat",
    monogram: "SB",
    logoPath: "/suppliers/storebat.png",
    accent: "#64748b",
    domain: "batman.sarl",
    regionHint: { en: "USD Wholesale", ar: "جملة بالدولار USD" },
    summary: {
      en: "Structured digital catalog with explicit warranty terms and tiered reseller pricing.",
      ar: "كتالوج رقمي منظم بمدد ضمان محددة وتسعير متدرج للموزعين.",
    },
  },
  sajid_official: {
    kind: "sajid_official",
    name: "Sajid Official",
    monogram: "SO",
    logoPath: "/suppliers/sajid_official.svg",
    accent: "#2563eb",
    domain: "sajidofficial.com",
    regionHint: { en: "USD Catalog", ar: "كتالوج USD" },
    summary: {
      en: "Broad digital subscription and API credit inventory with real-time stock counts.",
      ar: "مخزون واسع من الاشتراكات الرقمية وأرصدة API مع تحديث فوري للمخزون.",
    },
  },
  pai_world: {
    kind: "pai_world",
    name: "P-AI World",
    monogram: "PA",
    logoPath: "/suppliers/pai_world.svg",
    accent: "#059669",
    domain: "p-ai.world",
    regionHint: { en: "USD AI & Digital", ar: "ذكاء اصطناعي USD" },
    summary: {
      en: "Specialized AI & SaaS reseller catalog with bulk discount tiers.",
      ar: "كتالوج متخصص لاشتراكات الذكاء الاصطناعي والبرمجيات مع شرائح خصم للكميات.",
    },
  },
  scoopy: {
    kind: "scoopy",
    name: "Scoopy",
    monogram: "SC",
    logoPath: "/suppliers/scoopy.png",
    accent: "#0284c7",
    domain: "scoopyvn.shop",
    regionHint: { en: "VND Storefront", ar: "مخزون VND" },
    summary: {
      en: "Structured warranty policies, delivery guidance, and retail reference pricing in VND.",
      ar: "سياسات ضمان واضحة وإرشادات تسليم وأسعار تجزئة مرجعية بالعملة الفيتنامية VND.",
    },
  },
  no_blok: {
    kind: "no_blok",
    name: "NoBlok",
    monogram: "NB",
    logoPath: null,
    accent: "#6366f1",
    domain: "noblok.mytunnel.org",
    regionHint: { en: "RUB Catalog", ar: "كتالوج RUB" },
    summary: {
      en: "Instant & on-demand creative and media subscriptions priced in RUB.",
      ar: "اشتراكات إبداعية وترفيهية بتسليم فوري أو عند الطلب بالروبل RUB.",
    },
  },
  prod_seller: {
    kind: "prod_seller",
    name: "ProdSeller",
    monogram: "PS",
    logoPath: null,
    accent: "#d97706",
    domain: "prodseller.com",
    regionHint: { en: "USDT Wholesale", ar: "جملة USDT" },
    summary: {
      en: "Detailed wholesale offers with public reference prices and activation notes in USDT.",
      ar: "عروض جملة مفصلة بأسعار مرجعية وملاحظات تفعيل بعملة USDT.",
    },
  },
  ai_toolify_studio: {
    kind: "ai_toolify_studio",
    name: "AIToolify Studio",
    monogram: "AT",
    logoPath: null,
    accent: "#0d9488",
    domain: "bot.aitoolifystudio.io",
    regionHint: { en: "USDT AI Tools", ar: "أدوات AI · USDT" },
    summary: {
      en: "AI productivity accounts, admin panels, and redeem codes settled in USDT.",
      ar: "حسابات أدوات الذكاء الاصطناعي ولوحات الإدارة وأكواد الاسترداد بعملة USDT.",
    },
  },
  digi_key_hub: {
    kind: "digi_key_hub",
    name: "DigiKeyHub",
    monogram: "DK",
    logoPath: "/suppliers/digikeyhub.png",
    accent: "#1d4ed8",
    domain: "digikeyhub.com",
    regionHint: { en: "Wholesale Keys", ar: "مفاتيح جملة" },
    summary: {
      en: "Approved wholesale digital key supplier ready for credential configuration.",
      ar: "مورد معتمد لمفاتيح الجملة الرقمية جاهز لإضافة بيانات الاعتماد.",
    },
  },
  resell_with_me: {
    kind: "resell_with_me",
    name: "ResellWithMe",
    monogram: "RW",
    logoPath: "/suppliers/resellwithme.png",
    accent: "#7c3aed",
    domain: "resellwithme.com",
    regionHint: { en: "Gift Cards & Top-ups", ar: "بطاقات وشحن" },
    summary: {
      en: "Approved gift-card and subscription supplier ready for credential configuration.",
      ar: "مورد معتمد لبطاقات الهدايا والاشتراكات جاهز لإضافة بيانات الاعتماد.",
    },
  },
};

export function getSupplierIdentity(kind: SupplierKind): SupplierIdentity {
  return SUPPLIER_IDENTITIES[kind];
}

const SUPPLIER_ALIASES: Record<string, SupplierKind> = {
  storebat: "store_bat",
  noblok: "no_blok",
  prodseller: "prod_seller",
  aitoolify_studio: "ai_toolify_studio",
  aitoolify: "ai_toolify_studio",
  digikeyhub: "digi_key_hub",
  resellwithme: "resell_with_me",
};

export function resolveSupplierKindParam(raw: string): SupplierKind | null {
  const normalized = raw.trim().toLowerCase();
  if (normalized in SUPPLIER_IDENTITIES) return normalized as SupplierKind;
  return SUPPLIER_ALIASES[normalized] ?? null;
}

export function isValidSupplierKind(raw: string): raw is SupplierKind {
  return raw in SUPPLIER_IDENTITIES;
}

export function authModeLabel(mode: SupplierAuthMode): string {
  switch (mode) {
    case "header_x_buyer_key":
      return "x-buyer-key";
    case "header_x_reseller_key":
      return "X-Reseller-Key";
    case "header_x_api_key":
      return "X-API-Key";
    case "header_bearer":
      return "Bearer";
    case "header_bearer_or_x_api_key":
      return "Bearer / X-API-Key";
  }
}

export function statusBadgeVariant(
  status: SupplierConnectionStatus,
): "success" | "warning" | "failure" | "secondary" {
  switch (status) {
    case "healthy":
      return "success";
    case "degraded":
    case "rate_limited":
      return "warning";
    case "error":
      return "failure";
    default:
      return "secondary";
  }
}

export function statusLabel(
  status: SupplierConnectionStatus,
  locale: Locale,
): string {
  const ar: Record<SupplierConnectionStatus, string> = {
    healthy: "متصل وسليم",
    degraded: "متدهور جزئياً",
    rate_limited: "حد معدل مؤقت",
    error: "خطأ اتصال",
    unconfigured: "بانتظار المفتاح",
  };
  const en: Record<SupplierConnectionStatus, string> = {
    healthy: "Healthy",
    degraded: "Degraded",
    rate_limited: "Rate Limited",
    error: "Error",
    unconfigured: "Needs Key",
  };
  return (locale === "ar" ? ar : en)[status];
}

export function classificationLabel(
  cls: OfferClassification,
  locale: Locale,
): string {
  const ar: Record<OfferClassification, string> = {
    standard_digital: "اشتراك رقمي",
    official_credit: "رصيد / بطاقة رسمية",
    api_proxy_service: "خدمة API بروكسي",
    excluded_social_boost: "مستبعد: دعم تواصل",
    excluded_test_item: "مستبعد: عنصر تجريبي",
  };
  const en: Record<OfferClassification, string> = {
    standard_digital: "Digital Subscription",
    official_credit: "Official Credit",
    api_proxy_service: "API Proxy Service",
    excluded_social_boost: "Excluded: Social Boost",
    excluded_test_item: "Excluded: Test Item",
  };
  return (locale === "ar" ? ar : en)[cls];
}

export function classificationBadgeVariant(
  cls: OfferClassification,
): "info" | "brand" | "lime" | "warning" | "secondary" {
  switch (cls) {
    case "standard_digital":
      return "info";
    case "official_credit":
      return "brand";
    case "api_proxy_service":
      return "lime";
    default:
      return "warning";
  }
}

export function activationLabel(mode: ActivationMode, locale: Locale): string {
  const ar: Record<ActivationMode, string> = {
    account: "حساب كامل",
    slot: "مقعد مشترك",
    account_upgrade: "ترقية الحساب",
    license_key: "مفتاح ترخيص",
    email_service: "تفعيل عبر البريد",
    token_topup: "شحن رصيد / توكن",
    manual: "تسليم يدوي",
    instant_code: "كود فوري",
    unspecified: "غير محدد",
  };
  const en: Record<ActivationMode, string> = {
    account: "Full Account",
    slot: "Shared Seat",
    account_upgrade: "Account Upgrade",
    license_key: "License Key",
    email_service: "Email Invite",
    token_topup: "Credit / Top-up",
    manual: "Manual Delivery",
    instant_code: "Instant Code",
    unspecified: "Unspecified",
  };
  return (locale === "ar" ? ar : en)[mode];
}

export function deliveryModeLabel(
  mode: string | null | undefined,
  locale: Locale,
): string {
  if (!mode) return locale === "ar" ? "غير محدد" : "Unspecified";
  const normalized = mode.trim().toLowerCase();
  const map: Record<string, { ar: string; en: string }> = {
    instant: { ar: "تسليم فوري", en: "Instant" },
    stock: { ar: "فوري من المخزون", en: "From Stock" },
    manual: { ar: "تسليم يدوي", en: "Manual" },
    on_demand: { ar: "عند الطلب", en: "On Demand" },
    auto: { ar: "تلقائي", en: "Automatic" },
    automated: { ar: "تلقائي", en: "Automated" },
    code: { ar: "كود استرداد", en: "Redeem Code" },
    account: { ar: "بيانات حساب", en: "Account Credentials" },
    email: { ar: "دعوة عبر البريد", en: "Email Activation" },
  };
  const found = map[normalized];
  return found ? found[locale] : mode;
}

export function formatDurationText(
  value: number | null | undefined,
  unit: DurationUnit | null | undefined,
  locale: Locale,
): string {
  if (!value || !unit) return locale === "ar" ? "غير محددة" : "Unspecified";
  if (locale === "ar") {
    const units: Record<DurationUnit, string> = {
      day: "يوم",
      month: "شهر",
      year: "سنة",
    };
    return `${formatNumber(value, locale)} ${units[unit]}`;
  }
  return `${formatNumber(value, locale)} ${unit}${value === 1 ? "" : "s"}`;
}

export function formatStockSummary(
  offer: Pick<
    SupplierOfferRecord,
    | "is_excluded"
    | "exclusion_reason"
    | "is_available"
    | "stock_kind"
    | "stock_quantity"
  >,
  locale: Locale,
): { label: string; variant: "success" | "warning" | "failure" | "secondary" } {
  if (offer.is_excluded) {
    return {
      label: locale === "ar" ? "مستبعد" : "Excluded",
      variant: "warning",
    };
  }
  if (!offer.is_available) {
    return {
      label: locale === "ar" ? "نفد المخزون" : "Out of Stock",
      variant: "failure",
    };
  }
  if (offer.stock_kind === "finite") {
    const qty = offer.stock_quantity ?? 0;
    return {
      label:
        locale === "ar"
          ? `${formatNumber(qty, locale)} متوفر`
          : `${formatNumber(qty, locale)} in stock`,
      variant: "success",
    };
  }
  if (offer.stock_kind === "unlimited") {
    return {
      label: locale === "ar" ? "غير محدود" : "Unlimited",
      variant: "success",
    };
  }
  if (offer.stock_kind === "on_demand") {
    return {
      label: locale === "ar" ? "عند الطلب" : "On Demand",
      variant: "secondary",
    };
  }
  return {
    label: locale === "ar" ? "متاح" : "Available",
    variant: "success",
  };
}

export function stockKindLabel(kind: StockKind, locale: Locale): string {
  const ar: Record<StockKind, string> = {
    finite: "مخزون محدد",
    unlimited: "غير محدود",
    on_demand: "عند الطلب",
    removed: "أُزيل",
  };
  const en: Record<StockKind, string> = {
    finite: "Finite Stock",
    unlimited: "Unlimited",
    on_demand: "On Demand",
    removed: "Removed",
  };
  return (locale === "ar" ? ar : en)[kind];
}

export function formatWarrantyBadge(
  offer: Pick<
    SupplierOfferRecord,
    "warranty_days" | "warranty_kind" | "warranty_summary"
  >,
  locale: Locale,
): string {
  if (offer.warranty_days != null) {
    if (offer.warranty_days === 0) {
      return locale === "ar" ? "بدون ضمان (0 يوم)" : "No warranty (0d)";
    }
    return locale === "ar"
      ? `${formatNumber(offer.warranty_days, locale)} يوم`
      : `${formatNumber(offer.warranty_days, locale)}d warranty`;
  }
  if (offer.warranty_summary) {
    return offer.warranty_summary.length > 44
      ? `${offer.warranty_summary.slice(0, 44)}…`
      : offer.warranty_summary;
  }
  if (offer.warranty_kind) return offer.warranty_kind;
  return "—";
}

export function changeKindLabel(kind: OfferChangeKind, locale: Locale): string {
  const ar: Record<OfferChangeKind, string> = {
    created: "عرض جديد",
    price_changed: "تغير السعر",
    availability_changed: "تغير التوفر",
    price_and_availability_changed: "تغير السعر والتوفر",
    removed: "أُزيل من المورّد",
    restored: "عادت إتاحته",
  };
  const en: Record<OfferChangeKind, string> = {
    created: "Added",
    price_changed: "Price Changed",
    availability_changed: "Availability Changed",
    price_and_availability_changed: "Price & Stock",
    removed: "Removed",
    restored: "Restored",
  };
  return (locale === "ar" ? ar : en)[kind];
}

export function scopeLabel(scope: PricingScopeType, locale: Locale): string {
  const ar: Record<PricingScopeType, string> = {
    manual: "سعر يدوي ثابت",
    package: "الباقة",
    product: "منتج مالفيرس",
    offer: "عرض المورّد",
    category: "الفئة",
    supplier: "المورّد",
    tier: "شريحة التكلفة",
    global: "القاعدة العامة",
  };
  const en: Record<PricingScopeType, string> = {
    manual: "Manual Override",
    package: "Package",
    product: "Mulverse Product",
    offer: "Supplier Offer",
    category: "Category",
    supplier: "Supplier",
    tier: "Cost Tier",
    global: "Global Default",
  };
  return (locale === "ar" ? ar : en)[scope];
}

export function profitModeLabel(mode: ProfitMode, locale: Locale): string {
  const ar: Record<ProfitMode, string> = {
    markup: "نسبة ربح على التكلفة (Markup)",
    margin: "هامش ربح من السعر (Margin)",
    fixed: "مبلغ ربح ثابت",
    percent_plus_fixed: "نسبة + مبلغ ثابت",
  };
  const en: Record<ProfitMode, string> = {
    markup: "Markup % (on cost)",
    margin: "Profit Margin % (of sell)",
    fixed: "Fixed Amount",
    percent_plus_fixed: "% + Fixed Amount",
  };
  return (locale === "ar" ? ar : en)[mode];
}

export function slugifyInput(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function formatNumber(
  value: number | null | undefined,
  locale: Locale,
): string {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat(
    locale === "ar" ? "ar-SA-u-nu-latn" : "en-US",
  ).format(value);
}

export function formatPriceAmount(
  amount: string | number | null | undefined,
  currency: string | null | undefined,
  locale: Locale,
): string {
  if (amount == null || amount === "") return "—";
  const numeric = typeof amount === "number" ? amount : Number(amount);
  const formatted = Number.isFinite(numeric)
    ? new Intl.NumberFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-US", {
        maximumFractionDigits: 4,
      }).format(numeric)
    : String(amount);
  return currency ? `${formatted} ${currency}` : formatted;
}

export function formatLatency(
  ms: number | null | undefined,
  locale: Locale,
): string {
  if (ms == null) return "—";
  if (ms >= 1000) {
    const secs = (ms / 1000).toFixed(ms >= 10000 ? 1 : 2);
    return locale === "ar" ? `${secs} ث` : `${secs}s`;
  }
  return locale === "ar"
    ? `${formatNumber(ms, locale)} مللي ث`
    : `${formatNumber(ms, locale)} ms`;
}

export function formatShortDate(
  value: string | null | undefined,
  locale: Locale,
): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(
    locale === "ar" ? "ar-SA-u-nu-latn" : "en-US",
    {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    },
  ).format(date);
}

export function formatFullDate(
  value: string | null | undefined,
  locale: Locale,
): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(
    locale === "ar" ? "ar-SA-u-nu-latn" : "en-US",
    {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    },
  ).format(date);
}

export function safeParseJson(raw: string | null | undefined): unknown | null {
  if (!raw || !raw.trim()) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function numericCost(cost: string): number {
  const n = Number(cost);
  return Number.isFinite(n) ? n : Number.POSITIVE_INFINITY;
}

const SUPPLIER_ACCOUNT_STORAGE_PREFIX = "mulverse:commerce:selected-account:";

export function rememberSupplierAccount(
  kind: SupplierKind,
  accountId: string,
): void {
  if (typeof window === "undefined" || !accountId) return;
  try {
    sessionStorage.setItem(
      `${SUPPLIER_ACCOUNT_STORAGE_PREFIX}${kind}`,
      accountId,
    );
  } catch {
    // Ignore storage quota / privacy mode failures gracefully
  }
}

export function readRememberedSupplierAccount(kind: SupplierKind): string {
  if (typeof window === "undefined") return "";
  try {
    return (
      sessionStorage.getItem(`${SUPPLIER_ACCOUNT_STORAGE_PREFIX}${kind}`) ?? ""
    );
  } catch {
    return "";
  }
}

export function sourceModelLabel(
  model: ProductSourceModel | string | null | undefined,
  locale: Locale,
): string {
  switch (model) {
    case "manual":
      return locale === "ar" ? "يدوي بالكامل" : "Manual Only";
    case "supplier_backed":
      return locale === "ar" ? "مدعوم بمورد" : "Supplier-Backed";
    default:
      return locale === "ar" ? "هجين (Mulverse + مورد)" : "Hybrid";
  }
}

export function fieldPolicyLabel(
  policy: FieldSourcePolicy | string | null | undefined,
  locale: Locale,
): string {
  switch (policy) {
    case "supplier_managed":
      return locale === "ar" ? "يتحدث من المورد" : "Supplier Managed";
    case "derived":
      return locale === "ar" ? "مشتق تلقائياً" : "Derived";
    case "manual_locked":
      return locale === "ar" ? "مقفل يدوياً" : "Manual Locked";
    default:
      return locale === "ar" ? "إدارة مالفيرس" : "Mulverse Managed";
  }
}

export function linkRoleLabel(
  role: PackageSupplierLinkRole | string,
  locale: Locale,
): string {
  switch (role) {
    case "primary":
      return locale === "ar" ? "المورّد الأساسي" : "Primary Supplier";
    case "backup":
      return locale === "ar" ? "المورّد الاحتياطي" : "Backup Supplier";
    default:
      return locale === "ar" ? "مورّد بديل" : "Alternative Supplier";
  }
}
