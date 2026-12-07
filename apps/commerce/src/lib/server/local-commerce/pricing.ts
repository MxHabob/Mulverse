import { roundToStep } from "@mulverse/catalog";
import type {
  FxRateRecord,
  PriceCalculationBreakdown,
} from "#lib/commerce-sdk/index.js";
import type { LaunchCampaignConfig, LocalPriceQuote } from "./types.js";

export const DEFAULT_USD_TO_YER = 550;
export const DEFAULT_SAR_TO_YER = 140;
export const DEFAULT_USD_TO_SAR = 3.93;
export const DEFAULT_VND_PER_USD = 25500;
export const DEFAULT_RUB_PER_USD = 92;
export const DEFAULT_SMALL_TICKET_THRESHOLD_USD = 8;
export const DEFAULT_SMALL_OFFICIAL_MARKUP = 35;
export const DEFAULT_LARGE_OFFICIAL_MARKUP = 25;
export const DEFAULT_LAUNCH_MARKUP = 10;

export function createDefaultLaunchCampaign(): LaunchCampaignConfig {
  return {
    enabled: true,
    nameAr: "حملة الافتتاح — هامش 10% (بدل 35% للصغير و25% للكبير)",
    nameEn:
      "Launch Campaign — 10% Intro Margin (vs 35% Small / 25% Large Official)",
    smallTicketThresholdUsd: DEFAULT_SMALL_TICKET_THRESHOLD_USD,
    smallTicketOfficialMarkupPercent: DEFAULT_SMALL_OFFICIAL_MARKUP,
    largeTicketOfficialMarkupPercent: DEFAULT_LARGE_OFFICIAL_MARKUP,
    officialMarkupPercent: DEFAULT_LARGE_OFFICIAL_MARKUP,
    launchMarkupPercent: DEFAULT_LAUNCH_MARKUP,
    defaultExtraFeePercent: 0,
    defaultExtraFeeFixedYer: 0,
    minNetProfitYer: 150,
    roundingStepYer: 50,
    roundingStepUsd: 0.05,
    productOverrides: {},
    updatedAt: new Date().toISOString(),
  };
}

export function createDefaultFxRates(): FxRateRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: "fx-usd-yer",
      from_currency: "USD",
      to_currency: "YER",
      rate: String(DEFAULT_USD_TO_YER),
      is_active: true,
      effective_at: now,
      notes: "Default USD to Yemeni Rial rate (1 USD = 550 YER)",
      created_at: now,
      updated_at: now,
      updated_by: "local-operator",
    },
    {
      id: "fx-sar-yer",
      from_currency: "SAR",
      to_currency: "YER",
      rate: String(DEFAULT_SAR_TO_YER),
      is_active: true,
      effective_at: now,
      notes:
        "Default Saudi Riyal to Yemeni Rial rate (1 SAR = 140 YER · 100 SAR = 14,000 YER)",
      created_at: now,
      updated_at: now,
      updated_by: "local-operator",
    },
    {
      id: "fx-usd-sar",
      from_currency: "USD",
      to_currency: "SAR",
      rate: String(DEFAULT_USD_TO_SAR),
      is_active: true,
      effective_at: now,
      notes: "Consistent USD to SAR rate matching 550 / 140 = 3.93 SAR",
      created_at: now,
      updated_at: now,
      updated_by: "local-operator",
    },
    {
      id: "fx-usdt-yer",
      from_currency: "USDT",
      to_currency: "YER",
      rate: String(DEFAULT_USD_TO_YER),
      is_active: true,
      effective_at: now,
      notes: "USDT pegged 1:1 with USD (550 YER)",
      created_at: now,
      updated_at: now,
      updated_by: "local-operator",
    },
    {
      id: "fx-usd-vnd",
      from_currency: "USD",
      to_currency: "VND",
      rate: String(DEFAULT_VND_PER_USD),
      is_active: true,
      effective_at: now,
      notes: "Reference USD to VND supplier conversion rate",
      created_at: now,
      updated_at: now,
      updated_by: "local-operator",
    },
    {
      id: "fx-usd-rub",
      from_currency: "USD",
      to_currency: "RUB",
      rate: String(DEFAULT_RUB_PER_USD),
      is_active: true,
      effective_at: now,
      notes: "Reference USD to RUB supplier conversion rate",
      created_at: now,
      updated_at: now,
      updated_by: "local-operator",
    },
  ];
}

function findActiveRate(
  fxRates: readonly FxRateRecord[],
  from: string,
  to: string,
): number | null {
  const f = from.toUpperCase();
  const t = to.toUpperCase();
  if (f === t) return 1;
  const direct = fxRates.find(
    (r) =>
      r.is_active &&
      r.from_currency.toUpperCase() === f &&
      r.to_currency.toUpperCase() === t,
  );
  if (direct && Number(direct.rate) > 0) return Number(direct.rate);
  const inv = fxRates.find(
    (r) =>
      r.is_active &&
      r.from_currency.toUpperCase() === t &&
      r.to_currency.toUpperCase() === f,
  );
  if (inv && Number(inv.rate) > 0) return 1 / Number(inv.rate);
  return null;
}

export function resolveUsdToYer(fxRates: readonly FxRateRecord[]): number {
  return findActiveRate(fxRates, "USD", "YER") ?? DEFAULT_USD_TO_YER;
}

export function resolveSarToYer(fxRates: readonly FxRateRecord[]): number {
  return findActiveRate(fxRates, "SAR", "YER") ?? DEFAULT_SAR_TO_YER;
}

export function resolveRateToUsd(
  currency: string,
  fxRates: readonly FxRateRecord[],
): number {
  const cur = (currency || "USD").toUpperCase();
  if (cur === "USD" || cur === "USDT" || cur === "USDC") return 1;
  const fromTable = findActiveRate(fxRates, cur, "USD");
  if (fromTable !== null) return fromTable;
  if (cur === "VND") return 1 / DEFAULT_VND_PER_USD;
  if (cur === "RUB") return 1 / DEFAULT_RUB_PER_USD;
  if (cur === "YER") return 1 / resolveUsdToYer(fxRates);
  return 1;
}

/**
 * Computes full YER & USD cost, official 20% retail price (`compareAtPrice`),
 * active 10% launch promo sell price (`price`), extra expenses, and guaranteed net profit.
 */
export function computeLocalOfferQuote(params: {
  wholesaleCost: number;
  wholesaleCurrency: string;
  pricePer?: number;
  quantity?: number;
  productSlug?: string | null;
  fxRates: readonly FxRateRecord[];
  campaign: LaunchCampaignConfig;
  overrideOfficialMarkup?: number | null;
  overrideLaunchMarkup?: number | null;
  overrideFixedSellYer?: number | null;
  overrideExtraFeeFixedYer?: number | null;
}): LocalPriceQuote {
  const pricePer = Math.max(1, params.pricePer ?? 1);
  const qty = Math.max(1, params.quantity ?? 1);
  const unitOriginal =
    Math.max(0, Number(params.wholesaleCost) || 0) / pricePer;
  const totalOriginal = unitOriginal * qty;

  const usdToYer = resolveUsdToYer(params.fxRates);
  const sarToYer = resolveSarToYer(params.fxRates);
  const fxToUsd = resolveRateToUsd(params.wholesaleCurrency, params.fxRates);
  const fxToYer = fxToUsd * usdToYer;

  const baseCostUsd = totalOriginal * fxToUsd;
  const baseCostYer = totalOriginal * fxToYer;

  const prodOv = params.productSlug
    ? params.campaign.productOverrides[params.productSlug]
    : undefined;
  const extraPct = Math.max(0, params.campaign.defaultExtraFeePercent || 0);
  const extraFixedYer = Math.max(
    0,
    params.overrideExtraFeeFixedYer ??
      prodOv?.extraFeeFixedYer ??
      params.campaign.defaultExtraFeeFixedYer ??
      0,
  );
  const extraExpensesYer = baseCostYer * (extraPct / 100) + extraFixedYer;
  const extraExpensesUsd = extraExpensesYer / usdToYer;

  const landedCostYer = baseCostYer + extraExpensesYer;
  const landedCostUsd = landedCostYer / usdToYer;

  const thresholdUsd = Math.max(
    0,
    Number(
      params.campaign.smallTicketThresholdUsd ??
        DEFAULT_SMALL_TICKET_THRESHOLD_USD,
    ),
  );
  const pricingTier: "small" | "large" =
    baseCostUsd <= thresholdUsd ? "small" : "large";
  const tieredOfficialMarkup =
    pricingTier === "small"
      ? Number(
          params.campaign.smallTicketOfficialMarkupPercent ??
            DEFAULT_SMALL_OFFICIAL_MARKUP,
        )
      : Number(
          params.campaign.largeTicketOfficialMarkupPercent ??
            params.campaign.officialMarkupPercent ??
            DEFAULT_LARGE_OFFICIAL_MARKUP,
        );

  const officialMarkupPercent = Math.max(
    0,
    params.overrideOfficialMarkup ??
      prodOv?.officialMarkupPercent ??
      tieredOfficialMarkup,
  );
  const launchMarkupPercent = Math.max(
    0,
    params.overrideLaunchMarkup ??
      prodOv?.launchMarkupPercent ??
      params.campaign.launchMarkupPercent,
  );
  const launchCampaignActive =
    (prodOv?.campaignEnabled ?? params.campaign.enabled) &&
    launchMarkupPercent < officialMarkupPercent;

  const activeMarkupPercent = launchCampaignActive
    ? launchMarkupPercent
    : officialMarkupPercent;

  // Official tiered retail price (35% for <= $8, 25% for > $8)
  const rawOfficialYer =
    prodOv?.profitMode === "fixed" && prodOv.fixedProfitYer !== undefined
      ? landedCostYer + prodOv.fixedProfitYer
      : landedCostYer * (1 + officialMarkupPercent / 100);
  const officialPriceYer = Math.max(
    Math.ceil(landedCostYer),
    roundToStep(rawOfficialYer, {
      mode: "ceil",
      step: params.campaign.roundingStepYer || 50,
    }),
  );
  const officialPriceUsd = Number(
    roundToStep(officialPriceYer / usdToYer, {
      mode: "ceil",
      step: params.campaign.roundingStepUsd || 0.05,
    }).toFixed(2),
  );

  // Active sell price (10% during launch campaign, or official 20% when paused, or manual fixed YER)
  let rawSellYer: number;
  if (params.overrideFixedSellYer && params.overrideFixedSellYer > 0) {
    rawSellYer = params.overrideFixedSellYer;
  } else if (
    prodOv?.profitMode === "fixed" &&
    prodOv.fixedProfitYer !== undefined
  ) {
    rawSellYer = landedCostYer + prodOv.fixedProfitYer;
  } else {
    rawSellYer = landedCostYer * (1 + activeMarkupPercent / 100);
  }

  let minProfitGuardApplied = false;
  const minProfitYer = Math.max(0, params.campaign.minNetProfitYer || 0);
  if (
    !params.overrideFixedSellYer &&
    rawSellYer - landedCostYer < minProfitYer &&
    landedCostYer > 0
  ) {
    rawSellYer = landedCostYer + minProfitYer;
    minProfitGuardApplied = true;
  }

  const sellPriceYer = roundToStep(rawSellYer, {
    mode: "ceil",
    step: params.campaign.roundingStepYer || 50,
  });
  const roundSar = (rawSar: number): number => {
    const step = rawSar < 10 ? 0.25 : 0.5;
    return Number(roundToStep(rawSar, { mode: "ceil", step }).toFixed(2));
  };
  // Ensure official price stays strictly >= sell price when launch campaign is active
  const finalOfficialYer = launchCampaignActive
    ? Math.max(officialPriceYer, sellPriceYer)
    : sellPriceYer;
  const finalOfficialSar = roundSar(finalOfficialYer / sarToYer);
  const sellPriceSar = roundSar(sellPriceYer / sarToYer);
  const finalOfficialUsd = Number(
    roundToStep(finalOfficialYer / usdToYer, {
      mode: "ceil",
      step: params.campaign.roundingStepUsd || 0.05,
    }).toFixed(2),
  );

  const sellPriceUsd = Number(
    roundToStep(sellPriceYer / usdToYer, {
      mode: "ceil",
      step: params.campaign.roundingStepUsd || 0.05,
    }).toFixed(2),
  );

  const netProfitYer = Math.round(sellPriceYer - landedCostYer);
  const netProfitUsd = Number((netProfitYer / usdToYer).toFixed(2));
  const actualMarginPercent =
    sellPriceYer > 0
      ? Number(((netProfitYer / sellPriceYer) * 100).toFixed(1))
      : 0;
  const savingsPercent =
    launchCampaignActive && finalOfficialYer > sellPriceYer
      ? Math.round(((finalOfficialYer - sellPriceYer) / finalOfficialYer) * 100)
      : 0;

  return {
    wholesaleOriginal: Number(totalOriginal.toFixed(4)),
    wholesaleCurrency: (params.wholesaleCurrency || "USD").toUpperCase(),
    fxToUsd,
    usdToYer,
    sarToYer,
    fxToYer,
    baseCostUsd: Number(baseCostUsd.toFixed(2)),
    baseCostYer: Math.round(baseCostYer),
    extraExpensesUsd: Number(extraExpensesUsd.toFixed(2)),
    extraExpensesYer: Math.round(extraExpensesYer),
    landedCostUsd: Number(landedCostUsd.toFixed(2)),
    landedCostYer: Math.round(landedCostYer),
    pricingTier,
    officialMarkupPercent,
    activeMarkupPercent,
    launchCampaignActive,
    officialPriceYer: finalOfficialYer,
    officialPriceSar: finalOfficialSar,
    officialPriceUsd: finalOfficialUsd,
    sellPriceYer,
    sellPriceSar,
    sellPriceUsd,
    netProfitYer,
    netProfitUsd,
    actualMarginPercent,
    savingsPercent,
    minProfitGuardApplied,
    isLossWarning: netProfitYer < 0,
  };
}

/**
 * Adapts a LocalPriceQuote into the SDK's `PriceCalculationBreakdown` DTO
 * so existing Commerce Pricing & Compare screens render live YER/USD breakdowns cleanly.
 */
export function toSdkBreakdown(
  quote: LocalPriceQuote,
  displayCurrency: "YER" | "USD" = "YER",
  quantity = 1,
): PriceCalculationBreakdown {
  const isYer = displayCurrency.toUpperCase() === "YER";
  const base = isYer ? quote.baseCostYer : quote.baseCostUsd;
  const exp = isYer ? quote.extraExpensesYer : quote.extraExpensesUsd;
  const landed = isYer ? quote.landedCostYer : quote.landedCostUsd;
  const sell = isYer ? quote.sellPriceYer : quote.sellPriceUsd;
  const profit = isYer ? quote.netProfitYer : quote.netProfitUsd;
  const fmt = (n: number) => (isYer ? String(Math.round(n)) : n.toFixed(2));

  return {
    actual_margin_percent: String(quote.actualMarginPercent),
    actual_markup_percent: String(quote.activeMarkupPercent),
    applied_rule_id: quote.launchCampaignActive
      ? "local-launch-10"
      : quote.pricingTier === "small"
        ? "local-official-small-35"
        : "local-official-large-25",
    applied_scope_target_id: "global",
    applied_scope_type: "global",
    base_cost_display: fmt(base),
    display_currency: isYer ? "YER" : "USD",
    fixed_expense: fmt(exp),
    fx_rate_effective_at: new Date().toISOString(),
    fx_rate_id: isYer ? "fx-usd-yer" : "fx-usd-usd",
    fx_rate_used: (isYer ? quote.fxToYer : quote.fxToUsd).toFixed(4),
    fx_resolution_kind: "direct",
    is_loss_warning: quote.isLossWarning,
    is_manual_fixed_price: false,
    landed_cost: fmt(landed),
    min_profit_guard_applied: quote.minProfitGuardApplied,
    net_profit: fmt(profit),
    other_expenses_amount: "0",
    payment_fee_amount: "0",
    percent_expense_amount: "0",
    pre_rounding_price: fmt(sell),
    price_per: 1,
    profit_mode: "markup",
    quantity,
    raw_profit_before_guard: fmt(profit),
    rounding_applied: true,
    sell_price: fmt(sell),
    total_expenses: fmt(exp),
    transfer_fee_amount: "0",
    unit_wholesale_cost: String(quote.wholesaleOriginal),
    warranty_reserve_amount: "0",
    wholesale_cost_original: String(quote.wholesaleOriginal),
    wholesale_currency: quote.wholesaleCurrency,
  };
}
