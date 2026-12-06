import { roundToStep } from "@mulverse/catalog";
import type { LivePriceQuote, LivePricingConfig } from "./types.js";

export const DEFAULT_USD_TO_YER = 550;
export const DEFAULT_SAR_TO_YER = 140;
export const DEFAULT_PROFIT_PERCENT = 10;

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
 * Resolves live FX rates and unified flat profit percentage from production env vars.
 */
export function resolveLivePricingConfig(
  env: Record<string, string | undefined> = process.env,
): LivePricingConfig {
  const usdToYer = parsePositive(env.MULVERSE_USD_TO_YER_RATE) ?? DEFAULT_USD_TO_YER;
  const sarToYer = parsePositive(env.MULVERSE_SAR_TO_YER_RATE) ?? DEFAULT_SAR_TO_YER;
  const usdToSar = Number((usdToYer / sarToYer).toFixed(2));
  const profitPercent =
    parseNonNegative(env.MULVERSE_PROFIT_PERCENT) ?? DEFAULT_PROFIT_PERCENT;

  return {
    usdToYer,
    sarToYer,
    usdToSar,
    profitPercent,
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

/**
 * Computes multi-currency customer sell prices (YER, SAR, USD)
 * using one unified flat profit percentage (`MULVERSE_PROFIT_PERCENT`, default 10%).
 */
export function computeLiveOfferQuote(params: {
  wholesaleCost: number;
  wholesaleCurrency: string;
  pricePer?: number;
  config: LivePricingConfig;
}): LivePriceQuote {
  const cfg = params.config;
  const pricePer = Math.max(1, params.pricePer ?? 1);
  const unitOriginal = Math.max(0, Number(params.wholesaleCost) || 0) / pricePer;

  const fxToUsd = resolveRateToUsd(params.wholesaleCurrency, cfg);
  const baseCostUsd = unitOriginal * fxToUsd;
  const baseCostYer = baseCostUsd * cfg.usdToYer;

  const rawSellYer = baseCostYer * (1 + cfg.profitPercent / 100);
  const sellPriceYer = roundToStep(rawSellYer, {
    mode: "ceil",
    step: ROUNDING_STEP_YER,
  });
  const sellPriceSar = roundSar(sellPriceYer / cfg.sarToYer);
  const sellPriceUsd = Number(
    roundToStep(sellPriceYer / cfg.usdToYer, {
      mode: "ceil",
      step: ROUNDING_STEP_USD,
    }).toFixed(2),
  );

  return {
    usdToYer: cfg.usdToYer,
    sarToYer: cfg.sarToYer,
    baseCostUsd: Number(baseCostUsd.toFixed(2)),
    baseCostYer: Math.round(baseCostYer),
    sellPriceYer,
    sellPriceSar,
    sellPriceUsd,
  };
}
