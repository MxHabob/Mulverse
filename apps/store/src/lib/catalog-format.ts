import { formatDuration, formatPrice } from "@mulverse/catalog";
import type { Duration, DurationUnit, Locale, Price } from "@mulverse/catalog";
import { m } from "#lib/paraglide/messages.js";

type PluralCategory = "zero" | "one" | "two" | "few" | "many" | "other";

const durationLabels: Record<
  DurationUnit,
  Record<PluralCategory, () => string>
> = {
  day: {
    zero: () => m.store_duration_day_zero(),
    one: () => m.store_duration_day_one(),
    two: () => m.store_duration_day_two(),
    few: () => m.store_duration_day_few(),
    many: () => m.store_duration_day_many(),
    other: () => m.store_duration_day_other(),
  },
  month: {
    zero: () => m.store_duration_month_zero(),
    one: () => m.store_duration_month_one(),
    two: () => m.store_duration_month_two(),
    few: () => m.store_duration_month_few(),
    many: () => m.store_duration_month_many(),
    other: () => m.store_duration_month_other(),
  },
  year: {
    zero: () => m.store_duration_year_zero(),
    one: () => m.store_duration_year_one(),
    two: () => m.store_duration_year_two(),
    few: () => m.store_duration_year_few(),
    many: () => m.store_duration_year_many(),
    other: () => m.store_duration_year_other(),
  },
};

function getDurationUnitLabel(
  unit: DurationUnit,
  count: number,
  locale: Locale,
): string {
  const category = new Intl.PluralRules(locale).select(count);
  return durationLabels[unit][category]();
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
  return formatDuration(duration, locale, (unit, count) =>
    getDurationUnitLabel(unit, count, locale),
  );
}
