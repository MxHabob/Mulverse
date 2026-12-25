import { roundToStep } from "@mulverse/catalog";
import { PRICING_DEFAULTS } from "#lib/config/pricing-config.js";
import { roundDisplayCurrencyAmount } from "#lib/currency-helpers.js";
import type { LivePriceQuote, LivePricingConfig } from "./types.js";

export const DEFAULT_USD_TO_YER = PRICING_DEFAULTS.usdToYer;
export const DEFAULT_DISPLAY_USD_TO_YER = PRICING_DEFAULTS.displayUsdToYer;
export const DEFAULT_SAR_TO_YER = PRICING_DEFAULTS.sarToYer;
export const DEFAULT_OP_FEE_PERCENT = PRICING_DEFAULTS.opFeePercent;
export const DEFAULT_OP_FEE_FIXED_YER = PRICING_DEFAULTS.opFeeFixedYer;
export const DEFAULT_PROFIT_SCALE = PRICING_DEFAULTS.profitScale;
export const DEFAULT_MIN_NET_PROFIT_YER = PRICING_DEFAULTS.minNetProfitYer;
export const DEFAULT_MAX_NET_PROFIT_YER = PRICING_DEFAULTS.maxNetProfitYer;
export const DEFAULT_LAUNCH_DISCOUNT_PERCENT =
  PRICING_DEFAULTS.launchDiscountPercent;

/** Hard zero-loss floor: net profit never drops below +5% above landed cost. */
const MIN_NET_PROFIT_FLOOR_PERCENT = 5;
const ROUNDING_STEP_YER = 50;

/**
 * Progressive marginal profit brackets (in USD landed cost).
 * Works like progressive tax brackets: continuous and strictly monotonic,
 * eliminating price-tier cliff inversions while keeping small orders profitable
 * and large orders competitively priced.
 */
const PROGRESSIVE_PROFIT_BRACKETS_USD: ReadonlyArray<{
  upToUsd: number;
  rate: number;
}> = [
  { upToUsd: 5, rate: 0.25 },
  { upToUsd: 20, rate: 0.16 },
  { upToUsd: 60, rate: 0.1 },
  { upToUsd: Number.POSITIVE_INFINITY, rate: 0.06 },
];

function parsePositive(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const parsed = Number(raw.trim());
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function parseNonNegative(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const parsed = Number(raw.trim());
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

/**
 * Resolves live FX rates, operational fees, progressive profit parameters,
 * and launch compare-at discount from environment variables.
 */
export function resolveLivePricingConfig(
  env: Record<string, string | undefined> = process.env,
): LivePricingConfig {
  const usdToYer =
    parsePositive(env.MULVERSE_USD_TO_YER_RATE) ?? DEFAULT_USD_TO_YER;
  const displayUsdToYer =
    parsePositive(env.MULVERSE_DISPLAY_USD_TO_YER_RATE) ?? usdToYer;
  const sarToYer =
    parsePositive(env.MULVERSE_SAR_TO_YER_RATE) ?? DEFAULT_SAR_TO_YER;
  const usdToSar = usdToYer / sarToYer;

  const opFeePercent = Math.min(
    30,
    parseNonNegative(env.MULVERSE_OP_FEE_PERCENT) ?? DEFAULT_OP_FEE_PERCENT,
  );
  const opFeeFixedYer =
    parseNonNegative(env.MULVERSE_OP_FEE_FIXED_YER) ?? DEFAULT_OP_FEE_FIXED_YER;
  const profitScale =
    parsePositive(env.MULVERSE_PROFIT_SCALE) ?? DEFAULT_PROFIT_SCALE;
  const minNetProfitYer =
    parseNonNegative(env.MULVERSE_MIN_PROFIT_YER) ?? DEFAULT_MIN_NET_PROFIT_YER;
  const maxNetProfitYer =
    parseNonNegative(env.MULVERSE_MAX_PROFIT_YER) ?? DEFAULT_MAX_NET_PROFIT_YER;
  const rawLaunchDiscount =
    parseNonNegative(env.MULVERSE_LAUNCH_DISCOUNT_PERCENT) ??
    DEFAULT_LAUNCH_DISCOUNT_PERCENT;
  const launchDiscountPercent = Math.min(60, rawLaunchDiscount);

  return {
    usdToYer,
    displayUsdToYer,
    sarToYer,
    usdToSar,
    opFeePercent,
    opFeeFixedYer,
    profitScale,
    minNetProfitYer,
    maxNetProfitYer,
    launchDiscountPercent,
    vndPerUsd:
      parsePositive(env.MULVERSE_VND_PER_USD) ?? PRICING_DEFAULTS.vndPerUsd,
    rubPerUsd:
      parsePositive(env.MULVERSE_RUB_PER_USD) ?? PRICING_DEFAULTS.rubPerUsd,
    aedPerUsd:
      parsePositive(env.MULVERSE_AED_PER_USD) ?? PRICING_DEFAULTS.aedPerUsd,
    eurPerUsd:
      parsePositive(env.MULVERSE_EUR_PER_USD) ?? PRICING_DEFAULTS.eurPerUsd,
    gbpPerUsd:
      parsePositive(env.MULVERSE_GBP_PER_USD) ?? PRICING_DEFAULTS.gbpPerUsd,
  };
}

/**
 * Resolves FX multiplier from supplier currency to USD.
 * Returns `null` for unknown currencies instead of silently assuming 1:1 USD.
 */
export function resolveRateToUsd(
  currency: string,
  cfg: LivePricingConfig,
): number | null {
  const cur = (currency || "USD").trim().toUpperCase();
  if (cur === "USD" || cur === "USDT" || cur === "USDC") return 1;
  if (cur === "VND") return 1 / cfg.vndPerUsd;
  if (cur === "RUB") return 1 / cfg.rubPerUsd;
  if (cur === "AED") return 1 / cfg.aedPerUsd;
  if (cur === "EUR") return 1 / cfg.eurPerUsd;
  if (cur === "GBP") return 1 / cfg.gbpPerUsd;
  if (cur === "SAR") return 1 / cfg.usdToSar;
  if (cur === "YER") return 1 / cfg.usdToYer;
  return null;
}

/**
 * Continuous marginal profit calculation in USD.
 * Example (before floor/cap/scale):
 * - $3  -> $0.75 (25.0%)
 * - $10 -> $2.05 (20.5%)
 * - $25 -> $4.15 (16.6%)
 * - $50 -> $6.65 (13.3%)
 * - $100 -> $10.05 (10.05%)
 */
export function computeProgressiveProfitUsd(landedCostUsd: number): number {
  if (!Number.isFinite(landedCostUsd) || landedCostUsd <= 0) return 0;
  let remaining = landedCostUsd;
  let prevCap = 0;
  let profit = 0;

  for (const bracket of PROGRESSIVE_PROFIT_BRACKETS_USD) {
    if (remaining <= 0) break;
    const span =
      bracket.upToUsd === Number.POSITIVE_INFINITY
        ? remaining
        : Math.min(remaining, bracket.upToUsd - prevCap);
    if (span > 0) {
      profit += span * bracket.rate;
      remaining -= span;
    }
    prevCap = bracket.upToUsd;
  }
  return profit;
}

function roundSar(rawSar: number): number {
  return roundDisplayCurrencyAmount(rawSar, "SAR");
}

function roundUsd(rawUsd: number): number {
  return roundDisplayCurrencyAmount(rawUsd, "USD");
}

/**
 * Computes fair, monotonic sell prices & compare-at official prices (YER, SAR, USD):
 * 1. Converts wholesale cost to USD/YER (rejects unknown currencies).
 * 2. Adds operational/payment/FX/warranty reserve fees -> `landedCostYer`.
 * 3. Applies continuous progressive marginal profit curve (`computeProgressiveProfitUsd`).
 * 4. Clamps net profit between `minFloor` (max(5% of landed, minNetProfitYer)) and `maxNetProfitYer`.
 * 5. Derives `officialPriceYer` above `sellPriceYer` when `launchDiscountPercent > 0`,
 *    so the actual sell price never erodes below the fair net profit.
 */
export function computeLiveOfferQuote(params: {
  wholesaleCost: number;
  wholesaleCurrency: string;
  pricePer?: number;
  config: LivePricingConfig;
}): LivePriceQuote {
  const cfg = params.config;
  const pricePer = Math.max(1, params.pricePer ?? 1);
  const unitOriginal =
    Math.max(0, Number(params.wholesaleCost) || 0) / pricePer;

  const fxToUsd = resolveRateToUsd(params.wholesaleCurrency, cfg);
  if (fxToUsd === null) {
    throw new Error(
      `Unsupported supplier wholesale currency: "${params.wholesaleCurrency}"`,
    );
  }

  const baseCostUsd = unitOriginal * fxToUsd;
  const baseCostYer = baseCostUsd * cfg.usdToYer;

  if (baseCostYer <= 0) {
    return {
      usdToYer: cfg.usdToYer,
      displayUsdToYer: cfg.displayUsdToYer,
      sarToYer: cfg.sarToYer,
      baseCostUsd: 0,
      baseCostYer: 0,
      landedCostYer: 0,
      minFloorYer: 0,
      netProfitYer: 0,
      netMarginPercent: 0,
      pricingTier: "progressive",
      officialMarkupPercent: 0,
      discountApplied: false,
      discountPercent: 0,
      officialPriceYer: 0,
      officialPriceSar: 0,
      officialPriceUsd: 0,
      sellPriceYer: 0,
      sellPriceSar: 0,
      sellPriceUsd: 0,
    };
  }

  const landedCostYer =
    baseCostYer * (1 + cfg.opFeePercent / 100) + cfg.opFeeFixedYer;
  const landedCostUsd = landedCostYer / cfg.usdToYer;

  const rawProgressiveProfitYer =
    computeProgressiveProfitUsd(landedCostUsd) * cfg.usdToYer * cfg.profitScale;

  const minFloorProfitYer = Math.max(
    landedCostYer * (MIN_NET_PROFIT_FLOOR_PERCENT / 100),
    cfg.minNetProfitYer,
  );
  const minFloorYer = roundToStep(landedCostYer + minFloorProfitYer, {
    mode: "ceil",
    step: ROUNDING_STEP_YER,
  });

  let targetProfitYer = rawProgressiveProfitYer;
  let pricingTier: LivePriceQuote["pricingTier"] = "progressive";

  if (targetProfitYer < minFloorProfitYer) {
    targetProfitYer = minFloorProfitYer;
    pricingTier = "min-profit-floor";
  } else if (cfg.maxNetProfitYer > 0 && targetProfitYer > cfg.maxNetProfitYer) {
    targetProfitYer = Math.max(minFloorProfitYer, cfg.maxNetProfitYer);
    pricingTier = "profit-cap";
  }

  const rawSellYer = landedCostYer + targetProfitYer;
  const sellPriceYer = Math.max(
    minFloorYer,
    roundToStep(rawSellYer, { mode: "ceil", step: ROUNDING_STEP_YER }),
  );

  const netProfitYer = Math.round(sellPriceYer - landedCostYer);
  const netMarginPercent =
    sellPriceYer > 0
      ? Number(((netProfitYer / sellPriceYer) * 100).toFixed(2))
      : 0;

  const eligibleForLaunchDiscount = cfg.launchDiscountPercent > 0;
  let officialPriceYer = sellPriceYer;
  if (eligibleForLaunchDiscount) {
    const rawOfficialYer = sellPriceYer / (1 - cfg.launchDiscountPercent / 100);
    officialPriceYer = Math.max(
      sellPriceYer,
      roundToStep(rawOfficialYer, { mode: "ceil", step: ROUNDING_STEP_YER }),
    );
  }

  const discountApplied =
    eligibleForLaunchDiscount && officialPriceYer > sellPriceYer;
  const discountPercent = discountApplied
    ? Math.round(((officialPriceYer - sellPriceYer) / officialPriceYer) * 100)
    : 0;
  const officialMarkupPercent =
    baseCostYer > 0
      ? Number(
          (((officialPriceYer - baseCostYer) / baseCostYer) * 100).toFixed(1),
        )
      : 0;

  const sellPriceSar = roundSar(sellPriceYer / cfg.sarToYer);
  const officialPriceSar = discountApplied
    ? Math.max(sellPriceSar, roundSar(officialPriceYer / cfg.sarToYer))
    : sellPriceSar;
  const sellPriceUsd = roundUsd(sellPriceYer / cfg.displayUsdToYer);
  const officialPriceUsd = discountApplied
    ? Math.max(sellPriceUsd, roundUsd(officialPriceYer / cfg.displayUsdToYer))
    : sellPriceUsd;

  return {
    usdToYer: cfg.usdToYer,
    displayUsdToYer: cfg.displayUsdToYer,
    sarToYer: cfg.sarToYer,
    baseCostUsd: Number(baseCostUsd.toFixed(2)),
    baseCostYer: Math.round(baseCostYer),
    landedCostYer: Math.round(landedCostYer),
    minFloorYer,
    netProfitYer,
    netMarginPercent,
    pricingTier,
    officialMarkupPercent,
    discountApplied,
    discountPercent,
    officialPriceYer,
    officialPriceSar,
    officialPriceUsd,
    sellPriceYer,
    sellPriceSar,
    sellPriceUsd,
  };
}

/** Safe wrapper that returns `null` if the supplier currency is unsupported. */
export function tryComputeLiveOfferQuote(params: {
  wholesaleCost: number;
  wholesaleCurrency: string;
  pricePer?: number;
  config: LivePricingConfig;
}): LivePriceQuote | null {
  try {
    return computeLiveOfferQuote(params);
  } catch {
    return null;
  }
}
