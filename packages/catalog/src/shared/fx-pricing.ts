import type { Price, Text } from "./types.js";

export type MarkupRule =
  | { kind: "percent"; value: number }
  | { kind: "fixed"; value: number }
  | { kind: "percent-plus-fixed"; percent: number; fixed: number };

export type PricingTier = {
  /** Applies when cost (in cost currency) is <= maxCost. Omit for catch-all. */
  maxCost?: number;
  markup: MarkupRule;
  minProfit?: number;
};

export type RoundingMode = "round" | "ceil" | "floor";

export type RoundingRule = {
  /** Rounding increment in display currency (e.g. 50 or 100 for YER, 0.01 or 0.5 for USD). */
  step: number;
  mode?: RoundingMode;
};

export type CategoryPricingOverride = {
  enabled?: boolean;
  markup?: MarkupRule;
  minProfit?: number;
  rounding?: RoundingRule;
};

export type ProductPricingOverride = {
  enabled?: boolean;
  /** Fixed final sell price in display currency (bypasses markup, FX, and rounding). */
  fixedSellPrice?: Price;
  markup?: MarkupRule;
  minProfit?: number;
  rounding?: RoundingRule;
  /** Optional catalog/brand mapping overrides for dynamic supplier products. */
  appSlug?: string;
  categoryId?: string;
  name?: Text;
  description?: Text;
  featured?: boolean;
};

export type PricingPolicyConfig = {
  /** Target display currency (e.g. "YER" or "USD"). */
  displayCurrency: string;
  /**
   * Direct exchange rates keyed by `"FROM_TO"` (e.g. `"USD_YER": 535`).
   * Same-currency conversion automatically uses rate 1.
   */
  exchangeRates: Readonly<Record<string, number>>;
  /** Default markup applied when no product, category, or tier rule overrides it. */
  defaultMarkup: MarkupRule;
  /** Optional minimum profit in display currency. */
  minProfit?: number;
  /** Optional rounding applied after FX conversion and markup. */
  rounding?: RoundingRule;
  /** Optional cost-based markup tiers (evaluated from lowest maxCost to highest). */
  tiers?: readonly PricingTier[];
  /** Optional overrides keyed by category ID. */
  categoryOverrides?: Readonly<Record<string, CategoryPricingOverride>>;
  /** Optional overrides keyed by supplier product ID or SKU. */
  productOverrides?: Readonly<Record<string, ProductPricingOverride>>;
};

export type PricingContext = {
  productId?: string;
  categoryId?: string;
};

export type SellPriceResult = {
  sellPrice: Price;
  costInDisplayCurrency: number;
  profitAmount: number;
  exchangeRate: number;
  appliedRule:
    | "fixed-override"
    | "product-override"
    | "category-override"
    | "tier"
    | "default";
};

function roundPrecision(value: number, decimals = 6): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function roundToStep(value: number, rule?: RoundingRule): number {
  if (!Number.isFinite(value)) return value;
  if (!rule || !Number.isFinite(rule.step) || rule.step <= 0) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
  const mode = rule.mode ?? "round";
  const scaled = value / rule.step;
  let snapped: number;
  if (mode === "ceil") {
    snapped = Math.ceil(scaled - 1e-9);
  } else if (mode === "floor") {
    snapped = Math.floor(scaled + 1e-9);
  } else {
    snapped = Math.round(scaled);
  }
  return Math.round((snapped * rule.step + Number.EPSILON) * 100) / 100;
}

export function resolveExchangeRate(
  fromCurrency: string,
  toCurrency: string,
  exchangeRates: Readonly<Record<string, number>>,
): number | undefined {
  const from = fromCurrency.trim().toUpperCase();
  const to = toCurrency.trim().toUpperCase();
  if (!from || !to) return undefined;
  if (from === to) return 1;

  const directKey = `${from}_${to}`;
  const direct = exchangeRates[directKey];
  if (direct !== undefined && Number.isFinite(direct) && direct > 0) {
    return direct;
  }

  const inverseKey = `${to}_${from}`;
  const inverse = exchangeRates[inverseKey];
  if (inverse !== undefined && Number.isFinite(inverse) && inverse > 0) {
    return 1 / inverse;
  }

  return undefined;
}

function applyMarkup(baseAmount: number, rule: MarkupRule): number {
  if (rule.kind === "percent") {
    return baseAmount * (1 + rule.value / 100);
  }
  if (rule.kind === "fixed") {
    return baseAmount + rule.value;
  }
  return baseAmount * (1 + rule.percent / 100) + rule.fixed;
}

function selectTier(
  costAmount: number,
  tiers: readonly PricingTier[] | undefined,
): PricingTier | undefined {
  if (!tiers || tiers.length === 0) return undefined;
  const sorted = [...tiers].sort((a, b) => {
    const aMax = a.maxCost ?? Number.POSITIVE_INFINITY;
    const bMax = b.maxCost ?? Number.POSITIVE_INFINITY;
    return aMax - bMax;
  });
  return sorted.find(
    (tier) => tier.maxCost === undefined || costAmount <= tier.maxCost,
  );
}

/**
 * Computes the customer-facing sell price from a supplier cost price
 * using flexible markup rules, FX conversion, minimum profit guards, and rounding.
 */
export function calculateSellPrice(
  costPrice: Price,
  policy: PricingPolicyConfig,
  context: PricingContext = {},
): SellPriceResult | undefined {
  if (!Number.isFinite(costPrice.amount) || costPrice.amount < 0) {
    return undefined;
  }

  const productOverride = context.productId
    ? policy.productOverrides?.[context.productId]
    : undefined;
  const categoryOverride = context.categoryId
    ? policy.categoryOverrides?.[context.categoryId]
    : undefined;

  if (
    productOverride?.enabled === false ||
    categoryOverride?.enabled === false
  ) {
    return undefined;
  }

  const targetCurrency = policy.displayCurrency.trim().toUpperCase();
  const rate = resolveExchangeRate(
    costPrice.currency,
    targetCurrency,
    policy.exchangeRates,
  );
  if (rate === undefined) {
    return undefined;
  }

  const costInDisplayCurrency = roundPrecision(costPrice.amount * rate, 4);

  if (productOverride?.fixedSellPrice) {
    const fixed = productOverride.fixedSellPrice;
    const fixedRate = resolveExchangeRate(
      fixed.currency,
      targetCurrency,
      policy.exchangeRates,
    );
    if (
      fixedRate === undefined ||
      !Number.isFinite(fixed.amount) ||
      fixed.amount < 0
    ) {
      return undefined;
    }
    const sellAmount = roundPrecision(fixed.amount * fixedRate, 2);
    return {
      sellPrice: { amount: sellAmount, currency: targetCurrency },
      costInDisplayCurrency,
      profitAmount: roundPrecision(sellAmount - costInDisplayCurrency, 2),
      exchangeRate: rate,
      appliedRule: "fixed-override",
    };
  }

  let markup = policy.defaultMarkup;
  let minProfit = policy.minProfit;
  let appliedRule: SellPriceResult["appliedRule"] = "default";

  const tier = selectTier(costPrice.amount, policy.tiers);
  if (tier) {
    markup = tier.markup;
    if (tier.minProfit !== undefined) minProfit = tier.minProfit;
    appliedRule = "tier";
  }

  if (categoryOverride?.markup) {
    markup = categoryOverride.markup;
    appliedRule = "category-override";
  }
  if (categoryOverride?.minProfit !== undefined) {
    minProfit = categoryOverride.minProfit;
  }

  if (productOverride?.markup) {
    markup = productOverride.markup;
    appliedRule = "product-override";
  }
  if (productOverride?.minProfit !== undefined) {
    minProfit = productOverride.minProfit;
  }

  const rounding =
    productOverride?.rounding ?? categoryOverride?.rounding ?? policy.rounding;

  let rawSell = applyMarkup(costInDisplayCurrency, markup);
  if (minProfit !== undefined && Number.isFinite(minProfit) && minProfit > 0) {
    rawSell = Math.max(rawSell, costInDisplayCurrency + minProfit);
  }

  const roundedSell = roundToStep(rawSell, rounding);
  const finalSell = Math.max(0, roundedSell);

  return {
    sellPrice: {
      amount: finalSell,
      currency: targetCurrency,
    },
    costInDisplayCurrency,
    profitAmount: roundPrecision(finalSell - costInDisplayCurrency, 2),
    exchangeRate: rate,
    appliedRule,
  };
}
