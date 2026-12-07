import { roundToStep } from "@mulverse/catalog";
import type { LivePriceQuote, LivePricingConfig } from "./types.js";

export const DEFAULT_USD_TO_YER = 550;
export const DEFAULT_SAR_TO_YER = 140;
export const DEFAULT_PROFIT_PERCENT = 40;
export const DEFAULT_LAUNCH_DISCOUNT_PERCENT = 25;

export const MICRO_TIER_MAX_USD = 2;
export const MID_TIER_MAX_USD = 7;
export const MICRO_TIER_PROFIT_PERCENT = 75;
export const MID_TIER_PROFIT_PERCENT = 40;

/** Hard zero-loss floor: sell price never drops below +5% net profit above wholesale cost. */
const MIN_NET_PROFIT_FLOOR_PERCENT = 5;
const VND_PER_USD = 25_500;
const RUB_PER_USD = 92;
const ROUNDING_STEP_YER = 50;
const ROUNDING_STEP_USD = 0.05;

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
 * Resolves live FX rates, unified profit percentage (for >= $7 items),
 * and launch discount percentage directly from production env vars.
 */
export function resolveLivePricingConfig(
  env: Record<string, string | undefined> = process.env,
): LivePricingConfig {
  const usdToYer =
    parsePositive(env.MULVERSE_USD_TO_YER_RATE) ?? DEFAULT_USD_TO_YER;
  const sarToYer =
    parsePositive(env.MULVERSE_SAR_TO_YER_RATE) ?? DEFAULT_SAR_TO_YER;
  const usdToSar = Number((usdToYer / sarToYer).toFixed(2));
  const profitPercent =
    parseNonNegative(env.MULVERSE_PROFIT_PERCENT) ?? DEFAULT_PROFIT_PERCENT;
  const rawLaunchDiscount =
    parseNonNegative(env.MULVERSE_LAUNCH_DISCOUNT_PERCENT) ??
    DEFAULT_LAUNCH_DISCOUNT_PERCENT;
  const launchDiscountPercent = Math.min(80, rawLaunchDiscount);

  return {
    usdToYer,
    sarToYer,
    usdToSar,
    profitPercent,
    launchDiscountPercent,
  };
}

function resolveRateToUsd(currency: string, cfg: LivePricingConfig): number {
  const cur = (currency || "USD").trim().toUpperCase();
  if (cur === "USD" || cur === "USDT" || cur === "USDC") return 1;
  if (cur === "VND") return 1 / VND_PER_USD;
  if (cur === "RUB") return 1 / RUB_PER_USD;
  if (cur === "SAR") return 1 / cfg.usdToSar;
  if (cur === "YER") return 1 / cfg.usdToYer;
  return 1;
}

function roundSar(rawSar: number): number {
  const step = rawSar < 10 ? 0.25 : 0.5;
  return Number(roundToStep(rawSar, { mode: "ceil", step }).toFixed(2));
}

function roundUsd(rawUsd: number): number {
  return Number(
    roundToStep(rawUsd, { mode: "ceil", step: ROUNDING_STEP_USD }).toFixed(2),
  );
}

/**
 * Computes tiered official prices & launch-campaign discounted sell prices (YER, SAR, USD):
 * - Wholesale < $2: +75% fixed (excluded from launch discount — already micro-priced)
 * - Wholesale $2 to < $7: +40% official (eligible for launch discount)
 * - Wholesale >= $7: unified `MULVERSE_PROFIT_PERCENT` official (eligible for launch discount)
 * - Zero-loss floor: discounted sell price NEVER falls below +5% net profit above wholesale cost.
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
  const baseCostUsd = unitOriginal * fxToUsd;
  const baseCostYer = baseCostUsd * cfg.usdToYer;

  let pricingTier: LivePriceQuote["pricingTier"];
  let officialMarkupPercent: number;
  if (baseCostUsd < MICRO_TIER_MAX_USD) {
    pricingTier = "micro";
    officialMarkupPercent = MICRO_TIER_PROFIT_PERCENT;
  } else if (baseCostUsd < MID_TIER_MAX_USD) {
    pricingTier = "mid";
    officialMarkupPercent = MID_TIER_PROFIT_PERCENT;
  } else {
    pricingTier = "standard";
    officialMarkupPercent = cfg.profitPercent;
  }

  const rawOfficialYer = baseCostYer * (1 + officialMarkupPercent / 100);
  const officialPriceYer = Math.max(
    Math.ceil(baseCostYer),
    roundToStep(rawOfficialYer, { mode: "ceil", step: ROUNDING_STEP_YER }),
  );

  // Micro-priced items (< $2) never receive launch discounts
  const eligibleForLaunchDiscount =
    pricingTier !== "micro" && cfg.launchDiscountPercent > 0 && baseCostYer > 0;

  let sellPriceYer = officialPriceYer;
  if (eligibleForLaunchDiscount) {
    const rawDiscountedYer =
      officialPriceYer * (1 - cfg.launchDiscountPercent / 100);
    const minSafeYer = baseCostYer * (1 + MIN_NET_PROFIT_FLOOR_PERCENT / 100);
    const protectedSellYer = Math.max(rawDiscountedYer, minSafeYer);
    const roundedSellYer = roundToStep(protectedSellYer, {
      mode: "ceil",
      step: ROUNDING_STEP_YER,
    });
    sellPriceYer = Math.min(officialPriceYer, roundedSellYer);
  }

  const discountApplied =
    eligibleForLaunchDiscount && officialPriceYer > sellPriceYer;
  const discountPercent = discountApplied
    ? Math.round(((officialPriceYer - sellPriceYer) / officialPriceYer) * 100)
    : 0;

  const finalOfficialYer = discountApplied ? officialPriceYer : sellPriceYer;
  const sellPriceSar = roundSar(sellPriceYer / cfg.sarToYer);
  const officialPriceSar = discountApplied
    ? Math.max(sellPriceSar, roundSar(finalOfficialYer / cfg.sarToYer))
    : sellPriceSar;
  const sellPriceUsd = roundUsd(sellPriceYer / cfg.usdToYer);
  const officialPriceUsd = discountApplied
    ? Math.max(sellPriceUsd, roundUsd(finalOfficialYer / cfg.usdToYer))
    : sellPriceUsd;

  return {
    usdToYer: cfg.usdToYer,
    sarToYer: cfg.sarToYer,
    baseCostUsd: Number(baseCostUsd.toFixed(2)),
    baseCostYer: Math.round(baseCostYer),
    pricingTier,
    officialMarkupPercent,
    discountApplied,
    discountPercent,
    officialPriceYer: finalOfficialYer,
    officialPriceSar,
    officialPriceUsd,
    sellPriceYer,
    sellPriceSar,
    sellPriceUsd,
  };
}
