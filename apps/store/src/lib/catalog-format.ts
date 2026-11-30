import { formatDuration, formatPrice } from "@mulverse/catalog";
import type { Duration, DurationUnit, Locale, Price } from "@mulverse/catalog";
import { m } from "#lib/paraglide/messages.js";
import type { StoreLocale } from "#lib/i18n.js";

type PluralCategory = "zero" | "one" | "two" | "few" | "many" | "other";

const durationLabels: Record<
  DurationUnit,
  Record<PluralCategory, (locale: StoreLocale) => string>
> = {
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
  locale: Locale,
): string | undefined {
  return formatPrice(price, locale);
}

export function formatStoreDuration(
  duration: Duration | undefined,
  locale: Locale,
): string | undefined {
  const messageLocale: StoreLocale = locale === "ar" ? "ar" : "en";
  return formatDuration(duration, messageLocale, (unit, count) =>
    getDurationUnitLabel(unit, count, messageLocale),
  );
}
