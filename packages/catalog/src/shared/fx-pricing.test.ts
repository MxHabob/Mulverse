import { describe, expect, it } from "vitest";
import {
  calculateSellPrice,
  resolveExchangeRate,
  roundToStep,
  type PricingPolicyConfig,
} from "./fx-pricing.js";

const basePolicy: PricingPolicyConfig = {
  displayCurrency: "YER",
  exchangeRates: {
    USD_YER: 535,
  },
  defaultMarkup: { kind: "percent", value: 10 },
  rounding: { step: 100, mode: "ceil" },
};

describe("fx-pricing", () => {
  it("resolves direct, inverse, and same-currency exchange rates", () => {
    expect(resolveExchangeRate("USD", "USD", basePolicy.exchangeRates)).toBe(1);
    expect(resolveExchangeRate("USD", "YER", basePolicy.exchangeRates)).toBe(
      535,
    );
    expect(
      resolveExchangeRate("yer", "usd", basePolicy.exchangeRates),
    ).toBeCloseTo(1 / 535);
    expect(
      resolveExchangeRate("EUR", "YER", basePolicy.exchangeRates),
    ).toBeUndefined();
  });

  it("rounds numbers according to step and mode", () => {
    expect(roundToStep(5885, { step: 100, mode: "ceil" })).toBe(5900);
    expect(roundToStep(5885, { step: 100, mode: "floor" })).toBe(5800);
    expect(roundToStep(5849, { step: 100, mode: "round" })).toBe(5800);
    expect(roundToStep(5850, { step: 100, mode: "round" })).toBe(5900);
  });

  it("applies default percentage markup, FX conversion, and rounding", () => {
    // $10 * 535 = 5350 YER; +10% = 5885 YER; ceil(100) = 5900 YER
    const result = calculateSellPrice(
      { amount: 10, currency: "USD" },
      basePolicy,
    );
    expect(result).toEqual({
      sellPrice: { amount: 5900, currency: "YER" },
      costInDisplayCurrency: 5350,
      profitAmount: 550,
      exchangeRate: 535,
      appliedRule: "default",
    });
  });

  it("enforces minimum profit guard on low-cost items", () => {
    // $0.50 * 535 = 267.5 YER; +10% = 294.25 YER; minProfit 200 -> 467.5 YER; ceil(100) = 500
    const result = calculateSellPrice(
      { amount: 0.5, currency: "USD" },
      { ...basePolicy, minProfit: 200 },
    );
    expect(result?.sellPrice).toEqual({ amount: 500, currency: "YER" });
    expect(result?.profitAmount).toBe(232.5);
  });

  it("applies tiers, category overrides, and product overrides in priority order", () => {
    const policy: PricingPolicyConfig = {
      ...basePolicy,
      tiers: [
        {
          maxCost: 5,
          markup: { kind: "percent-plus-fixed", percent: 15, fixed: 100 },
        },
        { markup: { kind: "percent", value: 10 } },
      ],
      categoryOverrides: {
        api: {
          markup: { kind: "percent", value: 5 },
          rounding: { step: 50, mode: "ceil" },
        },
        hidden: { enabled: false },
      },
      productOverrides: {
        "prod-vip": { markup: { kind: "percent", value: 20 } },
        "prod-fixed": { fixedSellPrice: { amount: 4500, currency: "YER" } },
        "prod-disabled": { enabled: false },
      },
    };

    // Tier match (<= 5)
    const tierRes = calculateSellPrice({ amount: 2, currency: "USD" }, policy, {
      productId: "other",
      categoryId: "ai",
    });
    expect(tierRes?.appliedRule).toBe("tier");
    // 2 * 535 = 1070; * 1.15 + 100 = 1330.5 -> ceil 100 = 1400
    expect(tierRes?.sellPrice.amount).toBe(1400);

    // Category override
    const catRes = calculateSellPrice({ amount: 10, currency: "USD" }, policy, {
      productId: "other",
      categoryId: "api",
    });
    expect(catRes?.appliedRule).toBe("category-override");
    // 5350 * 1.05 = 5617.5 -> ceil 50 = 5650
    expect(catRes?.sellPrice.amount).toBe(5650);

    // Product override beats category override
    const prodRes = calculateSellPrice(
      { amount: 10, currency: "USD" },
      policy,
      {
        productId: "prod-vip",
        categoryId: "api",
      },
    );
    expect(prodRes?.appliedRule).toBe("product-override");

    // Fixed price override
    const fixedRes = calculateSellPrice(
      { amount: 10, currency: "USD" },
      policy,
      {
        productId: "prod-fixed",
        categoryId: "api",
      },
    );
    expect(fixedRes?.appliedRule).toBe("fixed-override");
    expect(fixedRes?.sellPrice).toEqual({ amount: 4500, currency: "YER" });

    // Disabled product or category returns undefined
    expect(
      calculateSellPrice({ amount: 10, currency: "USD" }, policy, {
        productId: "prod-disabled",
      }),
    ).toBeUndefined();
    expect(
      calculateSellPrice({ amount: 10, currency: "USD" }, policy, {
        categoryId: "hidden",
      }),
    ).toBeUndefined();
  });
});
