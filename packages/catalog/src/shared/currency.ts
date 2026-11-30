import type { Price } from "./types.js";

export function isValidCurrencyCode(currency: string): boolean {
  if (!/^[A-Z]{3}$/.test(currency)) return false;

  try {
    new Intl.NumberFormat("en", { style: "currency", currency });
    return true;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}

export function formatPrice(
  price: Price | undefined,
  locale: string = "ar",
): string | undefined {
  if (!price || !Number.isFinite(price.amount) || price.amount < 0)
    return undefined;
  if (!isValidCurrencyCode(price.currency)) return undefined;

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: price.currency,
  }).format(price.amount);
}
