import type { PricingPolicyConfig, RoundingRule } from "@mulverse/catalog";

export type CurrencyProfile = {
  rounding: RoundingRule;
  minProfit?: number;
};

export type StorePricingConfig = PricingPolicyConfig & {
  /** Per-currency rounding and minimum profit rules. */
  currencyProfiles: Readonly<Record<string, CurrencyProfile>>;
  /** ISO 3166-1 alpha-2 country code -> display currency mapping. */
  countryCurrencyMap: Readonly<Record<string, string>>;
  /** Fallback currency when visitor country is outside `countryCurrencyMap`. */
  fallbackVisitorCurrency: string;
};

/**
 * Central code-first pricing, FX conversion, Geo-IP currency mapping, and supplier override configuration.
 */
export const PRICING_DEFAULTS = {
  usdToYer: 590,
  displayUsdToYer: 590,
  sarToYer: 145,
  usdToSar: 590 / 145,
  displayUsdToSar: 590 / 145,
  /** Operational/payment/FX/warranty reserve percentage added to wholesale cost. */
  opFeePercent: 3,
  /** Fixed per-unit operational fee in YER. */
  opFeeFixedYer: 0,
  /** Multiplier on the progressive profit curve (1.0 = standard). */
  profitScale: 1,
  /** Minimum net profit floor in YER (protects small-ticket orders). */
  minNetProfitYer: 300,
  /** Maximum net profit cap in YER per unit (0 disables cap; keeps large orders fair). */
  maxNetProfitYer: 9000,
  /** Launch/compare-at discount percentage shown above the fair sell price (0 disables). */
  launchDiscountPercent: 15,
  vndPerUsd: 25_500,
  rubPerUsd: 92,
  aedPerUsd: 3.67,
  eurPerUsd: 0.92,
  gbpPerUsd: 0.79,
} as const;

export const STORE_DISPLAY_FX_DEFAULTS = {
  usdToYer: PRICING_DEFAULTS.displayUsdToYer,
  sarToYer: PRICING_DEFAULTS.sarToYer,
  usdToSar: PRICING_DEFAULTS.displayUsdToSar,
} as const;

export const defaultStorePricingConfig: StorePricingConfig = {
  displayCurrency: "YER",
  fallbackVisitorCurrency: "USD",
  exchangeRates: {
    USD_YER: PRICING_DEFAULTS.usdToYer,
    USD_SAR: PRICING_DEFAULTS.usdToSar,
    USD_AED: 3.67,
    VND_USD: 1 / PRICING_DEFAULTS.vndPerUsd,
    VND_YER: PRICING_DEFAULTS.usdToYer / PRICING_DEFAULTS.vndPerUsd,
    VND_SAR: PRICING_DEFAULTS.usdToSar / PRICING_DEFAULTS.vndPerUsd,
    VND_AED: 3.67 / PRICING_DEFAULTS.vndPerUsd,
  },
  defaultMarkup: {
    kind: "percent",
    value: 20,
  },
  minProfit: PRICING_DEFAULTS.minNetProfitYer,
  rounding: {
    step: 50,
    mode: "ceil",
  },
  currencyProfiles: {
    YER: {
      rounding: { step: 50, mode: "ceil" },
      minProfit: PRICING_DEFAULTS.minNetProfitYer,
    },
    SAR: { rounding: { step: 0.25, mode: "ceil" }, minProfit: 2 },
    USD: { rounding: { step: 0.01, mode: "ceil" }, minProfit: 0.5 },
  },
  countryCurrencyMap: {
    YE: "YER",
    SA: "SAR",
  },
  tiers: [],
  categoryOverrides: {},
  productOverrides: {},
};

function parsePositiveNumber(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const parsed = Number(raw.trim());
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export function extractVisitorCountryCode(
  headers: Pick<Headers, "get"> | undefined,
): string | undefined {
  if (!headers) return undefined;
  const raw =
    headers.get("x-vercel-ip-country") ??
    headers.get("cf-ipcountry") ??
    headers.get("x-country-code");
  const code = raw?.trim().toUpperCase();
  if (!code || code === "XX" || code === "T1" || !/^[A-Z]{2}$/.test(code)) {
    return undefined;
  }
  return code;
}

export function resolveVisitorDisplayCurrency(options: {
  headers?: Pick<Headers, "get">;
  preferredCurrency?: string;
  env?: Record<string, string | undefined>;
  config?: StorePricingConfig;
}): { currency: string; countryCode?: string } {
  const base = options.config ?? defaultStorePricingConfig;
  const supported = new Set(Object.keys(base.currencyProfiles));

  const preferred = options.preferredCurrency?.trim().toUpperCase();
  if (preferred && supported.has(preferred)) {
    return {
      currency: preferred,
      countryCode: extractVisitorCountryCode(options.headers),
    };
  }

  const countryCode = extractVisitorCountryCode(options.headers);
  if (countryCode) {
    const mapped = base.countryCurrencyMap[countryCode];
    if (mapped && supported.has(mapped)) {
      return { currency: mapped, countryCode };
    }
    return { currency: base.fallbackVisitorCurrency, countryCode };
  }

  const envCurrency =
    options.env?.MULVERSE_DISPLAY_CURRENCY?.trim().toUpperCase();
  if (envCurrency && supported.has(envCurrency)) {
    return { currency: envCurrency };
  }

  return { currency: base.displayCurrency };
}

export function resolveDisplayFxRates(
  env: Record<string, string | undefined> = process.env,
): { usdToYer: number; sarToYer: number; usdToSar: number } {
  const usdToYer =
    parsePositiveNumber(env.MULVERSE_DISPLAY_USD_TO_YER_RATE) ??
    parsePositiveNumber(env.MULVERSE_USD_TO_YER_RATE) ??
    STORE_DISPLAY_FX_DEFAULTS.usdToYer;
  const sarToYer =
    parsePositiveNumber(env.MULVERSE_SAR_TO_YER_RATE) ??
    STORE_DISPLAY_FX_DEFAULTS.sarToYer;
  return {
    usdToYer,
    sarToYer,
    usdToSar: Number((usdToYer / sarToYer).toFixed(2)),
  };
}

/**
 * Resolves visitor display currency and country from cookies and Geo-IP headers.
 */
export function resolveStorePricingConfig(
  env: Record<string, string | undefined> = process.env,
  visitor: { headers?: Pick<Headers, "get">; preferredCurrency?: string } = {},
): StorePricingConfig & { visitorCountry?: string } {
  const usdToYer =
    parsePositiveNumber(env.MULVERSE_USD_TO_YER_RATE) ??
    PRICING_DEFAULTS.usdToYer;
  const sarToYer =
    parsePositiveNumber(env.MULVERSE_SAR_TO_YER_RATE) ??
    PRICING_DEFAULTS.sarToYer;
  const usdToSar = Number((usdToYer / sarToYer).toFixed(2));
  const profitPercent = parsePositiveNumber(env.MULVERSE_PROFIT_PERCENT);
  const minProfitYer = parsePositiveNumber(env.MULVERSE_MIN_PROFIT_YER);

  const { currency: displayCurrency, countryCode } =
    resolveVisitorDisplayCurrency({
      headers: visitor.headers,
      preferredCurrency: visitor.preferredCurrency,
      env,
      config: defaultStorePricingConfig,
    });

  const profile = defaultStorePricingConfig.currencyProfiles[displayCurrency];

  return {
    ...defaultStorePricingConfig,
    displayCurrency,
    visitorCountry: countryCode,
    rounding: profile?.rounding ?? defaultStorePricingConfig.rounding,
    minProfit:
      displayCurrency === "YER" && minProfitYer !== undefined
        ? minProfitYer
        : (profile?.minProfit ?? defaultStorePricingConfig.minProfit),
    exchangeRates: {
      ...defaultStorePricingConfig.exchangeRates,
      USD_YER: usdToYer,
      USD_SAR: usdToSar,
      VND_YER: usdToYer / PRICING_DEFAULTS.vndPerUsd,
      VND_SAR: usdToSar / PRICING_DEFAULTS.vndPerUsd,
    },
    defaultMarkup:
      profitPercent !== undefined
        ? { kind: "percent", value: profitPercent }
        : defaultStorePricingConfig.defaultMarkup,
  };
}
