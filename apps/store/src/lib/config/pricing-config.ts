import type { PricingPolicyConfig, RoundingRule } from "@mulverse/catalog";

export type CanbosoRuntimeSettings = {
  /** Freshness window before background SWR refresh is triggered (ms). */
  freshTtlMs: number;
  /** Maximum age a stale snapshot may still be served while refreshing or on error (ms). */
  staleTtlMs: number;
  /** Upstream request timeout in milliseconds. */
  timeoutMs: number;
  /** Default supplier currency when API omits currency field. */
  defaultSupplierCurrency: string;
};

export type CurrencyProfile = {
  rounding: RoundingRule;
  minProfit?: number;
};

export type StorePricingConfig = PricingPolicyConfig & {
  canboso: CanbosoRuntimeSettings;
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
export const STORE_DISPLAY_FX_DEFAULTS = {
  usdToYer: 550,
  sarToYer: 140,
  usdToSar: 3.93,
} as const;

export const defaultStorePricingConfig: StorePricingConfig = {
  displayCurrency: "YER",
  fallbackVisitorCurrency: "USD",
  exchangeRates: {
    USD_YER: 535,
    USD_SAR: 3.75,
    USD_AED: 3.67,
    VND_USD: 1 / 25400,
    VND_YER: 535 / 25400,
    VND_SAR: 3.75 / 25400,
    VND_AED: 3.67 / 25400,
  },
  defaultMarkup: {
    kind: "percent",
    value: 10,
  },
  minProfit: 100,
  rounding: {
    step: 100,
    mode: "ceil",
  },
  currencyProfiles: {
    YER: { rounding: { step: 100, mode: "ceil" }, minProfit: 100 },
    SAR: { rounding: { step: 1, mode: "ceil" }, minProfit: 1 },
    AED: { rounding: { step: 1, mode: "ceil" }, minProfit: 1 },
    USD: { rounding: { step: 0.01, mode: "ceil" }, minProfit: 0.25 },
  },
  countryCurrencyMap: {
    YE: "YER",
    SA: "SAR",
    AE: "AED",
  },
  tiers: [
    // Example: smaller-ticket items get a slightly higher margin or fixed buffer
    // { maxCost: 3, markup: { kind: "percent-plus-fixed", percent: 12, fixed: 100 } },
  ],
  categoryOverrides: {
    // Example:
    // api: { markup: { kind: "percent", value: 8 } },
  },
  productOverrides: {
    // Keyed by Canboso product ID or SKU:
    // "canboso-product-id": {
    //   enabled: true,
    //   markup: { kind: "percent", value: 15 },
    //   appSlug: "chatgpt",
    //   name: { ar: "اسم مخصص", en: "Custom Name" },
    // },
  },
  canboso: {
    freshTtlMs: 60_000,
    staleTtlMs: 15 * 60_000,
    timeoutMs: 8_000,
    defaultSupplierCurrency: "USD",
  },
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

/**
 * Resolves active pricing policy for a visitor, combining `.env` overrides
 * (`MULVERSE_USD_TO_YER_RATE`, `MULVERSE_USD_TO_SAR_RATE`, `MULVERSE_DEFAULT_MARKUP_PERCENT`)
 * with Geo-IP / cookie currency detection and per-currency rounding/minProfit profiles.
 */
export function resolveStorePricingConfig(
  env: Record<string, string | undefined> = process.env,
  visitor: { headers?: Pick<Headers, "get">; preferredCurrency?: string } = {},
): StorePricingConfig & { visitorCountry?: string } {
  const usdToYer = parsePositiveNumber(env.MULVERSE_USD_TO_YER_RATE);
  const usdToSar = parsePositiveNumber(env.MULVERSE_USD_TO_SAR_RATE);
  const markupPercent = parsePositiveNumber(
    env.MULVERSE_DEFAULT_MARKUP_PERCENT,
  );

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
    minProfit: profile?.minProfit ?? defaultStorePricingConfig.minProfit,
    exchangeRates: {
      ...defaultStorePricingConfig.exchangeRates,
      ...(usdToYer ? { USD_YER: usdToYer } : {}),
      ...(usdToSar ? { USD_SAR: usdToSar } : {}),
    },
    defaultMarkup:
      markupPercent !== undefined
        ? { kind: "percent", value: markupPercent }
        : defaultStorePricingConfig.defaultMarkup,
  };
}
