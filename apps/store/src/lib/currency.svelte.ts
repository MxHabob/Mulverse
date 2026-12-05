import {
  normalizeStoreDisplayCurrency,
  STORE_CURRENCY_COOKIE,
  type StoreDisplayCurrency,
} from "#lib/currency-helpers.js";

export * from "#lib/currency-helpers.js";

let clientCurrencyOverride = $state<StoreDisplayCurrency | null>(null);

export function getStoreCurrency(
  serverCurrency?: string | null,
): StoreDisplayCurrency {
  if (clientCurrencyOverride !== null) {
    return clientCurrencyOverride;
  }
  return normalizeStoreDisplayCurrency(serverCurrency);
}

export function setStoreCurrency(next: StoreDisplayCurrency): void {
  const normalized = normalizeStoreDisplayCurrency(next);
  clientCurrencyOverride = normalized;
  if (typeof document !== "undefined") {
    document.cookie = `${STORE_CURRENCY_COOKIE}=${normalized}; path=/; max-age=31536000; SameSite=Lax`;
  }
}
