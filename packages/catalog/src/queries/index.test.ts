import { describe, expect, it } from "vitest";
import { starterCatalog } from "../data/catalog.js";
import { createLocalPreviewCatalog } from "../testing/preview-catalog.js";
import {
  calculateOfferTotal,
  clampOrderQuantity,
  createLogoSvg,
  filterApps,
  formatDuration,
  formatPrice,
  getApp,
  getAppAssets,
  getApplicableBulkDiscount,
  getCompareAtSavingsPercent,
  getImages,
  getLogo,
  getStockState,
  getSubscription,
  getSubscriptions,
  isOfferInStock,
  isOfferOrderable,
  validateCatalog,
} from "../index.js";

describe("catalog structure & public commercial separation", () => {
  it("provides 64 canonical apps across 8 categories with USD-only policy and zero internal supplier data", () => {
    expect(starterCatalog.categories).toHaveLength(8);
    expect(starterCatalog.categories.map((category) => category.id)).toContain(
      "api",
    );
    expect(
      starterCatalog.categories.find((category) => category.id === "api")?.kind,
    ).toBe("api");
    expect(starterCatalog.apps).toHaveLength(64);
    expect(new Set(starterCatalog.apps.map((app) => app.order)).size).toBe(64);
    expect(validateCatalog(starterCatalog)).toEqual([]);

    // Enforce USD-only across every customer price/credit value and ensure no supplier internals leak
    for (const app of starterCatalog.apps) {
      for (const sub of app.subscriptions) {
        if (sub.price) expect(sub.price.currency).toBe("USD");
        if (sub.compareAtPrice) expect(sub.compareAtPrice.currency).toBe("USD");
        if (sub.creditValue) expect(sub.creditValue.currency).toBe("USD");
        expect("supplier" in sub).toBe(false);
      }
    }
  });

  it("excludes legacy non-catalog apps and resolves aliases cleanly", () => {
    expect(getApp("disney-plus")).toBeUndefined();
    expect(getApp("peacock")).toBeUndefined();
    expect(getApp("coursera")).toBeUndefined();
    expect(getApp("bitwarden")).toBeUndefined();

    expect(getApp("chatgpt")?.id).toBe("chatgpt");
    expect(getApp("chatgpt-plus")?.id).toBe("chatgpt");
    expect(getApp("api-gpt")?.id).toBe("api-gpt");
    expect(getApp("codex-astra-api")?.id).toBe("api-gpt");
    expect(getApp("openai-api")?.id).toBe("api-gpt");
    expect(getApp("youtube-music")?.id).toBe("youtube");
    expect(getApp("adobe-photoshop")?.id).toBe("adobe");
    expect(getApp("proton-mail")?.id).toBe("proton");
    expect(getApp("claude-pro")?.id).toBe("claude");
    expect(getApp("tele")?.id).toBe("telegram");
    expect(getApp("express")?.id).toBe("expressvpn");
    expect(getApp("deepseek")?.id).toBe("deepseek-api");
    expect(getApp("qwen")?.id).toBe("qwen-api");
  });

  it("keeps unapproved offers non-orderable and excludes OTP/trial offers", () => {
    const chatgpt = getApp("chatgpt");
    expect(chatgpt?.offerGroups?.map((g) => g.id)).toEqual([
      "plus",
      "business",
      "pro",
    ]);
    // Unauthorized OTP rental and free-trial items must not exist
    expect(getSubscription("chatgpt", "cdk-otp-number-30d")).toBeUndefined();
    expect(
      getSubscription("chatgpt", "googlemail-free-trial-1m"),
    ).toBeUndefined();

    const vipPlus = getSubscription("chatgpt", "plus-vip-gpay-1m");
    expect(vipPlus?.status).toBe("coming-soon");
    expect(vipPlus?.price).toBeUndefined();
    expect(vipPlus?.stock).toEqual({
      kind: "limited",
      quantity: 113,
      lowStockThreshold: 10,
    });

    const apiGpt = getApp("api-gpt");
    expect(apiGpt?.categoryId).toBe("api");
    expect(apiGpt?.subscriptions).toHaveLength(8);
    expect(apiGpt?.subscriptions.map((s) => s.creditValue?.amount)).toEqual([
      10, 30, 50, 100, 200, 300, 500, 1000,
    ]);
    expect(apiGpt?.subscriptions.every((s) => s.price === undefined)).toBe(
      true,
    );

    const elevenlabs = getApp("elevenlabs");
    expect(elevenlabs?.subscriptions).toHaveLength(3);
    expect(elevenlabs?.subscriptions.every((s) => s.price === undefined)).toBe(
      true,
    );

    // No unapproved offer can be ordered before retail USD pricing is confirmed
    for (const app of starterCatalog.apps) {
      for (const sub of app.subscriptions) {
        expect(isOfferOrderable(app, sub)).toBe(false);
      }
    }
  });

  it("generates isolated YER preview catalog for all 64 apps without promos, discounts, warranties, or confirmed status", () => {
    const preview = createLocalPreviewCatalog(starterCatalog);
    expect(preview.apps).toHaveLength(64);
    expect(validateCatalog(preview)).toEqual([]);

    for (const app of preview.apps) {
      expect(app.status).toBe("active");
      expect(app.subscriptions.length).toBeGreaterThan(0);
      for (const sub of app.subscriptions) {
        expect(sub.status).toBe("active");
        expect(sub.dataOrigin).toBe("sample");
        expect(sub.price?.currency).toBe("YER");
        expect(sub.price?.amount).toBeGreaterThan(0);
        expect(sub.compareAtPrice).toBeUndefined();
        expect(sub.bulkDiscounts).toBeUndefined();
        expect(sub.warranty).toBeUndefined();
        expect("supplier" in sub).toBe(false);
        expect(isOfferOrderable(app, sub)).toBe(true);
      }
    }

    // Commercial starterCatalog remains strictly untouched
    for (const app of starterCatalog.apps) {
      for (const sub of app.subscriptions) {
        expect(isOfferOrderable(app, sub)).toBe(false);
      }
    }
  });

  it("filters by category and searches Arabic, English, alias, and credit terms", () => {
    expect(
      filterApps(starterCatalog.apps, {
        categoryId: "ai",
        query: "شات جي بي تي",
      }).map((app) => app.id),
    ).toEqual(["chatgpt"]);
    expect(
      filterApps(starterCatalog.apps, {
        categoryId: "api",
        query: "1000",
      }).map((app) => app.id),
    ).toEqual(["api-gpt"]);
    expect(
      filterApps(starterCatalog.apps, { query: "Spotify" }).map(
        (app) => app.id,
      ),
    ).toEqual(["spotify"]);
    expect(
      filterApps(starterCatalog.apps, {
        categoryId: "security",
        query: "surfshark",
      }).map((app) => app.id),
    ).toEqual(["surfshark"]);
  });

  it("excludes drafts unless requested", () => {
    const app = getApp("claude");
    if (!app) throw new Error("Expected starter app is missing.");

    const apps = [app, { ...app, id: "draft-app", status: "draft" as const }];
    expect(filterApps(apps)).toHaveLength(1);
    expect(filterApps(apps, { includeDrafts: true })).toHaveLength(2);
  });
});

describe("subscriptions & pricing calculations", () => {
  it("queries subscriptions by alias and groupId", () => {
    const plusOffers = getSubscriptions({
      appSlug: "chatgpt-plus",
      groupId: "plus",
    });
    expect(plusOffers).toHaveLength(5);
    expect(plusOffers.every((offer) => offer.appSlug === "chatgpt")).toBe(true);
    expect(getSubscription("spotify", "missing")).toBeUndefined();
  });

  it("calculates percentage bulk discounts and bonus-unit bulk tiers on approved USD retail offers", () => {
    const chatgpt = getApp("chatgpt");
    const vipOffer = getSubscription("chatgpt", "plus-vip-gpay-1m");
    const bonusOffer = getSubscription("chatgpt", "plus-bestseller-20d-1m");
    const lowStockOffer = getSubscription("chatgpt", "pro-100-3d-1m");
    if (!chatgpt || !vipOffer || !bonusOffer || !lowStockOffer) {
      throw new Error("Expected offers are missing.");
    }

    // Simulate merchant-approved USD retail prices and retail volume tiers
    const pricedVip = {
      ...vipOffer,
      status: "active" as const,
      price: { amount: 8, currency: "USD" },
      compareAtPrice: { amount: 10, currency: "USD" },
      bulkDiscounts: [
        { minQuantity: 5, type: "percent" as const, value: 1 },
        { minQuantity: 100, type: "percent" as const, value: 5.2 },
      ],
    };
    const pricedBonus = {
      ...bonusOffer,
      status: "active" as const,
      price: { amount: 6.5, currency: "USD" },
      bulkDiscounts: [
        { minQuantity: 20, type: "bonus-units" as const, value: 2 },
      ],
    };
    const pricedLowStock = {
      ...lowStockOffer,
      status: "active" as const,
      price: { amount: 85, currency: "USD" },
    };

    expect(
      getApplicableBulkDiscount(pricedVip.bulkDiscounts, 4),
    ).toBeUndefined();
    expect(getApplicableBulkDiscount(pricedVip.bulkDiscounts, 5)?.value).toBe(
      1,
    );
    expect(getApplicableBulkDiscount(pricedVip.bulkDiscounts, 100)?.value).toBe(
      5.2,
    );

    const calc100 = calculateOfferTotal(pricedVip, 100);
    expect(calc100?.subtotal).toBe(800);
    expect(calc100?.discountAmount).toBe(41.6);
    expect(calc100?.total).toBe(758.4);
    expect(calc100?.bonusUnits).toBe(0);

    const calcBonus = calculateOfferTotal(pricedBonus, 20);
    expect(calcBonus?.subtotal).toBe(130);
    expect(calcBonus?.total).toBe(130);
    expect(calcBonus?.bonusUnits).toBe(2);

    expect(getStockState(pricedLowStock)).toBe("low-stock");
    expect(clampOrderQuantity(pricedLowStock, 10)).toBe(2);
    expect(isOfferInStock(pricedLowStock)).toBe(true);
    expect(isOfferOrderable(chatgpt, pricedLowStock)).toBe(true);
    expect(isOfferOrderable(chatgpt, vipOffer)).toBe(false);
    expect(getCompareAtSavingsPercent(pricedVip)).toBe(20);
  });
});

describe("assets", () => {
  it("provides valid local SVG logos for all 64 canonical apps", () => {
    for (const app of starterCatalog.apps) {
      const logo = getLogo(app.slug, "en");
      expect(logo?.format).toBe("image/svg+xml");
      expect(logo?.svg).toContain("<svg");
      expect(logo?.dataUri).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
    }
    expect(getAppAssets("spotify", "en")?.logo.svg).toContain("<svg");
    expect(getImages("not-an-app")).toBeUndefined();
  });

  it("escapes dynamic text in generated SVG logos", () => {
    const svg = createLogoSvg(
      { monogram: "<N>", background: "#112233", foreground: "#ffffff" },
      "Example & service",
    );

    expect(svg).toContain("&lt;N&gt;");
    expect(svg).toContain("Example &amp; service");
  });
});

describe("formatting", () => {
  it("formats USD prices and durations including hour units", () => {
    expect(formatPrice({ amount: 4.54, currency: "USD" }, "en")).toContain(
      "4.54",
    );
    expect(
      formatPrice({ amount: 25, currency: "not-a-code" }, "en"),
    ).toBeUndefined();
    expect(
      formatDuration({ value: 24, unit: "hour" }, "en", (unit) => `${unit}s`),
    ).toBe("24 hours");
    expect(
      formatDuration({ value: 0, unit: "month" }, "en", () => "months"),
    ).toBeUndefined();
  });
});

describe("validation", () => {
  it("accepts the canonical catalog with zero issues", () => {
    expect(validateCatalog(starterCatalog)).toEqual([]);
  });

  it("reports invalid references, aliases, warranties, stock, and bulk discounts", () => {
    const app = getApp("chatgpt");
    if (!app) throw new Error("Expected starter app is missing.");

    const invalidCatalog = {
      ...starterCatalog,
      apps: [
        {
          ...app,
          status: "active" as const,
          categoryId: "missing-category",
          aliases: ["", "chatgpt"],
          offerGroups: [
            { id: "dup", label: "A", order: 1 },
            { id: "dup", label: "B", order: 2 },
          ],
          assets: {
            logoSvg: "<div>not svg</div>",
            images: [
              { id: "preview", src: "", alt: "Preview", width: 0 },
              { id: "preview", src: "/preview.png", alt: "Duplicate" },
            ],
          },
          subscriptions: [
            {
              id: "monthly",
              groupId: "unknown-group",
              name: "One month",
              duration: { value: 0, unit: "month" as const },
              price: { amount: -1, currency: "usd" },
              warranty: { kind: "limited" as const },
              stock: { kind: "limited" as const, quantity: -2 },
              quantity: { min: 0, max: 0 },
              bulkDiscounts: [
                { minQuantity: 1, type: "percent" as const, value: 120 },
              ],
              status: "active" as const,
              order: 1,
            },
          ],
        },
      ],
    };

    expect(
      new Set(validateCatalog(invalidCatalog).map((issue) => issue.code)),
    ).toEqual(
      new Set([
        "unknown-category",
        "empty-app-alias",
        "duplicate-app-alias",
        "duplicate-offer-group-id",
        "unknown-offer-group",
        "invalid-logo-svg",
        "duplicate-image-id",
        "empty-image-src",
        "invalid-image-dimension",
        "invalid-price",
        "invalid-currency",
        "invalid-duration",
        "limited-warranty-missing-duration",
        "invalid-stock-quantity",
        "invalid-quantity-min",
        "invalid-quantity-max",
        "invalid-bulk-discount-min",
        "invalid-bulk-discount-percent",
      ]),
    );
  });
});
