import {
  formatDuration,
  formatPrice,
  getStockState,
  getText,
} from "@mulverse/catalog";
import type {
  App,
  BulkDiscount,
  DataOrigin,
  Duration,
  DurationUnit,
  OfferBadgeKind,
  Price,
  StockState,
  Subscription,
  Warranty,
} from "@mulverse/catalog";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

type PluralCategory = "zero" | "one" | "two" | "few" | "many" | "other";

const durationLabels: Record<
  DurationUnit,
  Record<PluralCategory, (locale: StoreLocale) => string>
> = {
  hour: {
    zero: (locale) => m.store_duration_hour_zero({}, { locale }),
    one: (locale) => m.store_duration_hour_one({}, { locale }),
    two: (locale) => m.store_duration_hour_two({}, { locale }),
    few: (locale) => m.store_duration_hour_few({}, { locale }),
    many: (locale) => m.store_duration_hour_many({}, { locale }),
    other: (locale) => m.store_duration_hour_other({}, { locale }),
  },
  day: {
    zero: (locale) => m.store_duration_day_zero({}, { locale }),
    one: (locale) => m.store_duration_day_one({}, { locale }),
    two: (locale) => m.store_duration_day_two({}, { locale }),
    few: (locale) => m.store_duration_day_few({}, { locale }),
    many: (locale) => m.store_duration_day_many({}, { locale }),
    other: (locale) => m.store_duration_day_other({}, { locale }),
  },
  month: {
    zero: (locale) => m.store_duration_month_zero({}, { locale }),
    one: (locale) => m.store_duration_month_one({}, { locale }),
    two: (locale) => m.store_duration_month_two({}, { locale }),
    few: (locale) => m.store_duration_month_few({}, { locale }),
    many: (locale) => m.store_duration_month_many({}, { locale }),
    other: (locale) => m.store_duration_month_other({}, { locale }),
  },
  year: {
    zero: (locale) => m.store_duration_year_zero({}, { locale }),
    one: (locale) => m.store_duration_year_one({}, { locale }),
    two: (locale) => m.store_duration_year_two({}, { locale }),
    few: (locale) => m.store_duration_year_few({}, { locale }),
    many: (locale) => m.store_duration_year_many({}, { locale }),
    other: (locale) => m.store_duration_year_other({}, { locale }),
  },
};

function getDurationUnitLabel(
  unit: DurationUnit,
  count: number,
  locale: StoreLocale,
): string {
  const category = new Intl.PluralRules(locale).select(count);
  return durationLabels[unit][category](locale);
}

export function formatStorePrice(
  price: Price | undefined,
  locale: StoreLocale,
): string | undefined {
  if (!price || !Number.isFinite(price.amount) || price.amount < 0) {
    return undefined;
  }
  const code = price.currency.toUpperCase();
  const isWhole = Number.isInteger(price.amount);
  if (code === "YER") {
    const formatted = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: isWhole ? 0 : 2,
      maximumFractionDigits: isWhole ? 0 : 2,
    }).format(price.amount);
    return `${formatted} ${m.store_currency_yer_short({}, { locale })}`;
  }
  if (code === "SAR") {
    const formatted = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: isWhole ? 0 : 2,
      maximumFractionDigits: isWhole ? 0 : 2,
    }).format(price.amount);
    return `${formatted} ${m.store_currency_sar_short({}, { locale })}`;
  }
  // In Arabic interfaces, standard `$5.00` formatting reads much cleaner than `$US 5.00`
  if (code === "USD") {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(price.amount);
    } catch {
      return formatPrice(price, locale);
    }
  }
  return formatPrice(price, locale);
}

export function formatStoreCreditAmount(
  creditValue: Price | undefined,
  locale: StoreLocale,
): string | undefined {
  if (!creditValue) return undefined;
  const cur = creditValue.currency.toUpperCase();
  if (cur === "CREDITS" || cur === "TOKENS") {
    const amount =
      creditValue.amount >= 10_000_000 && creditValue.amount % 1_000_000 === 0
        ? `${creditValue.amount / 1_000_000}${locale === "ar" ? " مليون" : "M"}`
        : new Intl.NumberFormat("en-US", {
            maximumFractionDigits: 12,
          }).format(creditValue.amount);
    return cur === "TOKENS"
      ? m.store_api_tokens({ amount }, { locale })
      : m.store_api_credits({ amount }, { locale });
  }
  const isWhole = Number.isInteger(creditValue.amount);
  try {
    return new Intl.NumberFormat(locale === "ar" ? "en-US" : locale, {
      style: "currency",
      currency: creditValue.currency,
      maximumFractionDigits: isWhole ? 0 : 2,
      minimumFractionDigits: isWhole ? 0 : 2,
    }).format(creditValue.amount);
  } catch {
    return formatPrice(creditValue, locale);
  }
}

export function formatStoreDuration(
  duration: Duration | undefined,
  locale: StoreLocale,
): string | undefined {
  if (!duration || !Number.isInteger(duration.value) || duration.value <= 0) {
    return undefined;
  }
  if (locale === "ar") {
    if (duration.value === 1 || duration.value === 2) {
      return getDurationUnitLabel(duration.unit, duration.value, "ar");
    }
    const formattedNumber = new Intl.NumberFormat("en-US").format(
      duration.value,
    );
    return `${formattedNumber} ${getDurationUnitLabel(duration.unit, duration.value, "ar")}`;
  }
  return formatDuration(duration, "en", (unit, count) =>
    getDurationUnitLabel(unit, count, "en"),
  );
}

export function formatStoreWarranty(
  warranty: Warranty | undefined,
  locale: StoreLocale,
): string | undefined {
  if (!warranty) return undefined;
  if (warranty.label) return getText(warranty.label, locale);
  if (warranty.kind === "full") {
    return m.store_warranty_full({}, { locale });
  }
  if (warranty.kind === "none") {
    return m.store_warranty_none({}, { locale });
  }
  const formatted = formatStoreDuration(warranty.duration, locale);
  if (!formatted) return undefined;
  return m.store_warranty_limited({ duration: formatted }, { locale });
}

export function formatStoreStock(
  offer: Subscription,
  locale: StoreLocale,
): { state: StockState; label: string } | undefined {
  const state = getStockState(offer);
  if (state === "unknown") return undefined;
  if (state === "unlimited") {
    return { state, label: m.store_stock_unlimited({}, { locale }) };
  }
  if (state === "available") {
    return { state, label: m.store_stock_available({}, { locale }) };
  }
  if (state === "out-of-stock") {
    return { state, label: m.store_stock_out({}, { locale }) };
  }
  const count = offer.stock?.kind === "limited" ? offer.stock.quantity : 0;
  if (state === "low-stock") {
    return { state, label: m.store_stock_low({ count }, { locale }) };
  }
  return { state, label: m.store_stock_in_stock({ count }, { locale }) };
}

export function formatStoreBulkTier(
  tier: BulkDiscount,
  locale: StoreLocale,
): string {
  if (tier.type === "percent") {
    return m.store_bulk_percent_tier(
      { min: tier.minQuantity, value: tier.value },
      { locale },
    );
  }
  return m.store_bulk_bonus_tier(
    { min: tier.minQuantity, value: tier.value },
    { locale },
  );
}

export function formatStoreOfferBadge(
  badge: OfferBadgeKind,
  locale: StoreLocale,
): string {
  if (badge === "vip") return m.store_badge_vip({}, { locale });
  if (badge === "best-seller") return m.store_badge_best_seller({}, { locale });
  if (badge === "popular") return m.store_badge_popular({}, { locale });
  return m.store_badge_new({}, { locale });
}

export function resolveOfferDataOrigin(offer: Subscription): DataOrigin {
  return offer.dataOrigin ?? "sample";
}

export function resolveAppDataOrigin(app: App): DataOrigin {
  if (app.subscriptions.length === 0) {
    return app.categoryId === "api" ? "reference" : "sample";
  }
  if (app.subscriptions.every((offer) => offer.dataOrigin === "confirmed")) {
    return "confirmed";
  }
  if (app.subscriptions.some((offer) => offer.dataOrigin === "reference")) {
    return "reference";
  }
  return "sample";
}

export function formatOriginBadge(
  origin: DataOrigin,
  locale: StoreLocale,
): string {
  if (origin === "confirmed") {
    return m.store_origin_confirmed_badge({}, { locale });
  }
  if (origin === "reference") {
    return m.store_origin_reference_badge({}, { locale });
  }
  return m.store_origin_sample_badge({}, { locale });
}

export function formatStoreSavedBadge(
  amountText: string,
  locale: StoreLocale,
): string {
  return m.store_discount_applied(
    { amount: `\u2066${amountText}\u2069` },
    { locale },
  );
}
