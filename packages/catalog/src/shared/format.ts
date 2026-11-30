import { formatPrice } from "./currency.js";
import type { Duration, DurationUnit } from "./types.js";

export { formatPrice };

export function formatDuration(
  duration: Duration | undefined,
  locale: string,
  getUnitLabel: (unit: DurationUnit, value: number) => string,
): string | undefined {
  if (!duration || !Number.isInteger(duration.value) || duration.value <= 0)
    return undefined;

  const count = new Intl.NumberFormat(locale).format(duration.value);
  return `${count} ${getUnitLabel(duration.unit, duration.value)}`;
}
