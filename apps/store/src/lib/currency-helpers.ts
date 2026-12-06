import {
  type Price,
  roundToStep,
  type Subscription,
} from "@mulverse/catalog";
import { STORE_DISPLAY_FX_DEFAULTS } from "#lib/config/pricing-config.js";

export const STORE_DISPLAY_CURRENCIES = ["YER", "SAR", "USD"] as const;
export type StoreDisplayCurrency = (typeof STORE_DISPLAY_CURRENCIES)[number];
export const STORE_CURRENCY_COOKIE = "mulverse_currency";

export type StoreDisplayFxRates = {
  usdToYer: number;
  sarToYer: number;
  usdToSar: number;
};

export type CurrencyPricePair = {
  price: number;
  compareAtPrice?: number;
};

export type CurrencyPriceMatrix = Record<
  string,
  Partial<Record<StoreDisplayCurrency, CurrencyPricePair>>
>;

export type StoreCurrencyMeta = {
  code: StoreDisplayCurrency;
  triggerLabelAr: string;
  triggerLabelEn: string;
  stripLabelAr: string;
  stripLabelEn: string;
  menuNameAr: string;
  menuNameEn: string;
  symbolAr: string;
  symbolEn: string;
};

export const STORE_CURRENCY_OPTIONS: readonly StoreCurrencyMeta[] = [
  {
    code: "YER",
    triggerLabelAr: "ر.ي",
    triggerLabelEn: "YER",
    stripLabelAr: "ر.ي يمني",
    stripLabelEn: "YER",
    menuNameAr: "ريال يمني",
    menuNameEn: "Yemeni Rial",
    symbolAr: "ر.ي",
    symbolEn: "YER",
  },
  {
    code: "SAR",
    triggerLabelAr: "ر.س",
    triggerLabelEn: "SAR",
    stripLabelAr: "ر.س سعودي",
    stripLabelEn: "SAR",
    menuNameAr: "ريال سعودي",
    menuNameEn: "Saudi Riyal",
    symbolAr: "ر.س",
    symbolEn: "SAR",
  },
  {
    code: "USD",
    triggerLabelAr: "$",
    triggerLabelEn: "USD",
    stripLabelAr: "$ دولار",
    stripLabelEn: "USD",
    menuNameAr: "دولار أمريكي",
    menuNameEn: "US Dollar",
    symbolAr: "$",
    symbolEn: "$",
  },
];

export function normalizeStoreDisplayCurrency(
  value: string | null | undefined,
): StoreDisplayCurrency {
  const upper = value?.trim().toUpperCase();
  if (upper === "SAR" || upper === "USD" || upper === "YER") {
    return upper;
  }
  return "YER";
}

export function getStoreCurrencyMeta(
  currency: StoreDisplayCurrency,
): StoreCurrencyMeta {
  return (
    STORE_CURRENCY_OPTIONS.find((item) => item.code === currency) ??
    STORE_CURRENCY_OPTIONS[0]!
  );
}

function roundMoney2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundDisplayCurrencyAmount(
  amount: number,
  currency: StoreDisplayCurrency,
): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (currency === "YER") {
    return Math.max(50, roundToStep(amount, { mode: "ceil", step: 50 }));
  }
  if (currency === "SAR") {
    const step = amount < 10 ? 0.25 : 0.5;
    return Math.max(
      0.25,
      roundMoney2(roundToStep(amount, { mode: "ceil", step })),
    );
  }
  return Math.max(
    0.05,
    roundMoney2(roundToStep(amount, { mode: "ceil", step: 0.05 })),
  );
}

export function convertCurrencyAmount(
  amount: number,
  fromCurrency: string,
  toCurrency: StoreDisplayCurrency,
  fxRates?: StoreDisplayFxRates | null,
): number {
  const upperFrom = fromCurrency.trim().toUpperCase();
  if (upperFrom === toCurrency) {
    return amount;
  }
  const fx = fxRates ?? STORE_DISPLAY_FX_DEFAULTS;
  let yerAmount = amount;
  if (upperFrom === "SAR") {
    yerAmount = amount * fx.sarToYer;
  } else if (upperFrom === "USD") {
    yerAmount = amount * fx.usdToYer;
  } else if (upperFrom !== "YER") {
    return amount;
  }

  if (toCurrency === "YER") {
    return roundDisplayCurrencyAmount(yerAmount, "YER");
  }
  if (toCurrency === "SAR") {
    return roundDisplayCurrencyAmount(yerAmount / fx.sarToYer, "SAR");
  }
  return roundDisplayCurrencyAmount(yerAmount / fx.usdToYer, "USD");
}

export function convertPriceToDisplayCurrency(
  price: Price | undefined,
  targetCurrency: StoreDisplayCurrency,
  fxRates?: StoreDisplayFxRates | null,
): Price | undefined {
  if (!price) return undefined;
  const upperFrom = price.currency.trim().toUpperCase();
  if (upperFrom === targetCurrency) {
    return price;
  }
  if (upperFrom !== "YER" && upperFrom !== "SAR" && upperFrom !== "USD") {
    return price;
  }
  return {
    amount: convertCurrencyAmount(
      price.amount,
      upperFrom,
      targetCurrency,
      fxRates,
    ),
    currency: targetCurrency,
  };
}

export function resolveOfferMatrixKey(appId: string, offerId: string): string {
  return `${appId}::${offerId}`;
}

export function resolveOfferPricesForCurrency(params: {
  appId?: string;
  offer: Subscription;
  targetCurrency: StoreDisplayCurrency;
  matrix?: CurrencyPriceMatrix | null;
  fxRates?: StoreDisplayFxRates | null;
}): { price?: Price; compareAtPrice?: Price } {
  const { appId, offer, targetCurrency, matrix, fxRates } = params;
  if (appId && matrix) {
    const entry =
      matrix[resolveOfferMatrixKey(appId, offer.id)]?.[targetCurrency];
    if (entry && Number.isFinite(entry.price) && entry.price > 0) {
      return {
        price: { amount: entry.price, currency: targetCurrency },
        compareAtPrice:
          entry.compareAtPrice !== undefined &&
          Number.isFinite(entry.compareAtPrice) &&
          entry.compareAtPrice > entry.price
            ? { amount: entry.compareAtPrice, currency: targetCurrency }
            : undefined,
      };
    }
  }
  return {
    price: convertPriceToDisplayCurrency(offer.price, targetCurrency, fxRates),
    compareAtPrice: convertPriceToDisplayCurrency(
      offer.compareAtPrice,
      targetCurrency,
      fxRates,
    ),
  };
}

export function withOfferDisplayCurrency(params: {
  appId?: string;
  offer: Subscription;
  targetCurrency: StoreDisplayCurrency;
  matrix?: CurrencyPriceMatrix | null;
  fxRates?: StoreDisplayFxRates | null;
}): Subscription {
  const { appId, offer, targetCurrency, matrix, fxRates } = params;
  const currentUpper = offer.price?.currency?.trim().toUpperCase();
  const hasMatrixEntry = Boolean(
    appId && matrix?.[resolveOfferMatrixKey(appId, offer.id)]?.[targetCurrency],
  );
  if (currentUpper === targetCurrency && !hasMatrixEntry) {
    return offer;
  }
  const resolved = resolveOfferPricesForCurrency({
    appId,
    offer,
    targetCurrency,
    matrix,
    fxRates,
  });
  return {
    ...offer,
    price: resolved.price,
    compareAtPrice: resolved.compareAtPrice,
  };
}
