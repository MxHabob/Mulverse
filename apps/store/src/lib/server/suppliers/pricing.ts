import { roundToStep } from "@mulverse/catalog";
import { PRICING_DEFAULTS } from "#lib/config/pricing-config.js";
import { roundDisplayCurrencyAmount } from "#lib/currency-helpers.js";
import type { LivePriceQuote, LivePricingConfig } from "./types.js";

export const DEFAULT_USD_TO_YER = PRICING_DEFAULTS.usdToYer;
export const DEFAULT_DISPLAY_USD_TO_YER = PRICING_DEFAULTS.displayUsdToYer;
export const DEFAULT_SAR_TO_YER = PRICING_DEFAULTS.sarToYer;
export const DEFAULT_PROFIT_PERCENT = PRICING_DEFAULTS.profitPercent;
export const DEFAULT_MIN_NET_PROFIT_YER = PRICING_DEFAULTS.minNetProfitYer;
export const DEFAULT_LAUNCH_DISCOUNT_PERCENT =
  PRICING_DEFAULTS.launchDiscountPercent;

/** Hard zero-loss floor: sell price never drops below +5% net profit above wholesale cost. */
const MIN_NET_PROFIT_FLOOR_PERCENT = 5;
const VND_PER_USD = PRICING_DEFAULTS.vndPerUsd;
const RUB_PER_USD = PRICING_DEFAULTS.rubPerUsd;
const ROUNDING_STEP_YER = 50;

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
 * Resolves live FX rates, unified profit percentage, minimum net profit floor (YER),
 * and launch discount percentage directly from production env vars.
 */
export function resolveLivePricingConfig(
  env: Record<string, string | undefined> = process.env,
): LivePricingConfig {
  const usdToYer =
    parsePositive(env.MULVERSE_USD_TO_YER_RATE) ?? DEFAULT_USD_TO_YER;
  const displayUsdToYer =
    parsePositive(env.MULVERSE_DISPLAY_USD_TO_YER_RATE) ??
    DEFAULT_DISPLAY_USD_TO_YER;
  const sarToYer =
    parsePositive(env.MULVERSE_SAR_TO_YER_RATE) ?? DEFAULT_SAR_TO_YER;
  const usdToSar = Number((usdToYer / sarToYer).toFixed(2));
  const profitPercent =
    parseNonNegative(env.MULVERSE_PROFIT_PERCENT) ?? DEFAULT_PROFIT_PERCENT;
  const minNetProfitYer =
    parseNonNegative(env.MULVERSE_MIN_PROFIT_YER) ?? DEFAULT_MIN_NET_PROFIT_YER;
  const rawLaunchDiscount =
    parseNonNegative(env.MULVERSE_LAUNCH_DISCOUNT_PERCENT) ??
    DEFAULT_LAUNCH_DISCOUNT_PERCENT;
  const launchDiscountPercent = Math.min(80, rawLaunchDiscount);

  return {
    usdToYer,
    displayUsdToYer,
    sarToYer,
    usdToSar,
    profitPercent,
    minNetProfitYer,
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
  return roundDisplayCurrencyAmount(rawSar, "SAR");
}

function roundUsd(rawUsd: number): number {
  return roundDisplayCurrencyAmount(rawUsd, "USD");
}

/**
 * Computes official prices & launch-campaign discounted sell prices (YER, SAR, USD)
 * using a unified profit percentage plus a monotonic minimum net profit floor (YER):
 * - Official price: max(cost * (1 + profitPercent%), cost + minNetProfitYer)
 * - Launch discount: applies across all items while respecting max(+5% floor, +minNetProfitYer)
 * - Eliminates price-tier cliff inversions (e.g. $1.95 costing more than $2.05)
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

  const officialMarkupPercent = cfg.profitPercent;
  const percentBasedOfficialYer =
    baseCostYer * (1 + officialMarkupPercent / 100);
  const minFloorYer =
    baseCostYer > 0
      ? Math.max(
          baseCostYer * (1 + MIN_NET_PROFIT_FLOOR_PERCENT / 100),
          baseCostYer + cfg.minNetProfitYer,
        )
      : 0;

  const floorAppliedToOfficial =
    baseCostYer > 0 && minFloorYer > percentBasedOfficialYer;
  const rawOfficialYer = Math.max(percentBasedOfficialYer, minFloorYer);
  const officialPriceYer = Math.max(
    Math.ceil(baseCostYer),
    roundToStep(rawOfficialYer, { mode: "ceil", step: ROUNDING_STEP_YER }),
  );

  const eligibleForLaunchDiscount =
    cfg.launchDiscountPercent > 0 && baseCostYer > 0;

  let sellPriceYer = officialPriceYer;
  let floorAppliedToSell = false;
  if (eligibleForLaunchDiscount) {
    const rawDiscountedYer =
      officialPriceYer * (1 - cfg.launchDiscountPercent / 100);
    if (minFloorYer > rawDiscountedYer) {
      floorAppliedToSell = true;
    }
    const protectedSellYer = Math.max(rawDiscountedYer, minFloorYer);
    const roundedSellYer = roundToStep(protectedSellYer, {
      mode: "ceil",
      step: ROUNDING_STEP_YER,
    });
    sellPriceYer = Math.min(officialPriceYer, roundedSellYer);
  }

  const pricingTier: LivePriceQuote["pricingTier"] =
    floorAppliedToOfficial || floorAppliedToSell
      ? "min-profit-floor"
      : "standard";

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
  const sellPriceUsd = roundUsd(sellPriceYer / cfg.displayUsdToYer);
  const officialPriceUsd = discountApplied
    ? Math.max(sellPriceUsd, roundUsd(finalOfficialYer / cfg.displayUsdToYer))
    : sellPriceUsd;

  return {
    usdToYer: cfg.usdToYer,
    displayUsdToYer: cfg.displayUsdToYer,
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
