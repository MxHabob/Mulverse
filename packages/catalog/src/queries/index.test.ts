import { describe, expect, it } from "vitest";
import { starterCatalog } from "../data/catalog.js";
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

describe("catalog structure & canonical apps", () => {
  it("provides 56 canonical apps across 8 categories including API Keys & Credits", () => {
    expect(starterCatalog.isDemo).toBe(true);
    expect(starterCatalog.categories).toHaveLength(8);
    expect(starterCatalog.categories.map((category) => category.id)).toContain(
      "api",
    );
    expect(
      starterCatalog.categories.find((category) => category.id === "api")?.kind,
    ).toBe("api");
    expect(starterCatalog.apps).toHaveLength(56);
    expect(new Set(starterCatalog.apps.map((app) => app.order)).size).toBe(56);
    expect(validateCatalog(starterCatalog)).toEqual([]);
  });

  it("consolidates parent apps and resolves legacy aliases", () => {
    expect(getApp("chatgpt")?.id).toBe("chatgpt");
    expect(getApp("chatgpt-plus")?.id).toBe("chatgpt");
    expect(getApp("youtube-music")?.id).toBe("youtube");
    expect(getApp("youtube-kids")?.id).toBe("youtube");
    expect(getApp("adobe-photoshop")?.id).toBe("adobe");
    expect(getApp("proton-mail")?.id).toBe("proton");
    expect(getApp("claude-pro")?.id).toBe("claude");
    expect(getApp("openai-api")?.id).toBe("codex-astra-api");
    expect(getApp("claude-api")?.id).toBe("anthropic-api");
  });

  it("includes confirmed HitMeow offers for ChatGPT and Codex Astra API without inventing missing prices", () => {
    const chatgpt = getApp("chatgpt");
    expect(chatgpt?.subscriptions).toHaveLength(10);
    expect(chatgpt?.offerGroups?.map((g) => g.id)).toEqual([
      "plus",
      "business",
      "pro",
      "other",
    ]);

    const vipPlus = getSubscription("chatgpt", "plus-vip-gpay-1m");
    expect(vipPlus?.price).toEqual({ amount: 5, currency: "USD" });
    expect(vipPlus?.stock).toEqual({
      kind: "limited",
      quantity: 168,
      lowStockThreshold: 10,
    });
    expect(vipPlus?.bulkDiscounts).toHaveLength(5);

    const renewal = getSubscription("chatgpt", "business-renewal-1m");
    expect(renewal?.status).toBe("coming-soon");
    expect(renewal?.price).toBeUndefined();

    const codexApi = getApp("codex-astra-api");
    expect(codexApi?.categoryId).toBe("api");
    expect(codexApi?.subscriptions).toHaveLength(8);
    expect(codexApi?.subscriptions.map((s) => s.creditValue?.amount)).toEqual([
      10, 30, 50, 100, 200, 300, 500, 1000,
    ]);
    expect(getSubscription("codex-astra-api", "credit-500")?.stock).toEqual({
      kind: "available",
    });
    expect(getSubscription("codex-astra-api", "credit-1000")?.stock).toEqual({
      kind: "available",
    });

    const anthropicApi = getApp("anthropic-api");
    expect(anthropicApi?.categoryId).toBe("api");
    expect(anthropicApi?.status).toBe("coming-soon");
    expect(anthropicApi?.subscriptions).toHaveLength(0);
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
    ).toEqual(["codex-astra-api"]);
    expect(
      filterApps(starterCatalog.apps, { query: "Spotify" }).map(
        (app) => app.id,
      ),
    ).toEqual(["spotify"]);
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
    expect(plusOffers).toHaveLength(3);
    expect(plusOffers.every((offer) => offer.appSlug === "chatgpt")).toBe(true);
    expect(getSubscription("chatgpt-plus", "plus-vip-gpay-1m")?.price).toEqual({
      amount: 5,
      currency: "USD",
    });
    expect(getSubscription("spotify", "missing")).toBeUndefined();
  });

  it("calculates percentage bulk discounts and bonus-unit bulk tiers accurately", () => {
    const chatgpt = getApp("chatgpt");
    const vipOffer = getSubscription("chatgpt", "plus-vip-gpay-1m");
    const bonusOffer = getSubscription("chatgpt", "plus-bestseller-20d-1m");
    const lowStockOffer = getSubscription("chatgpt", "pro-200-1m");
    const unpricedOffer = getSubscription("chatgpt", "business-renewal-1m");
    const youtubeMonthly = getSubscription("youtube", "monthly");
    if (
      !chatgpt ||
      !vipOffer ||
      !bonusOffer ||
      !lowStockOffer ||
      !unpricedOffer ||
      !youtubeMonthly
    ) {
      throw new Error("Expected offers are missing.");
    }

    expect(getApplicableBulkDiscount(vipOffer.bulkDiscounts, 4)).toBeUndefined();
    expect(getApplicableBulkDiscount(vipOffer.bulkDiscounts, 5)?.value).toBe(1);
    expect(getApplicableBulkDiscount(vipOffer.bulkDiscounts, 100)?.value).toBe(
      5.2,
    );

    const calc100 = calculateOfferTotal(vipOffer, 100);
    expect(calc100?.subtotal).toBe(500);
    expect(calc100?.discountAmount).toBe(26);
    expect(calc100?.total).toBe(474);
    expect(calc100?.bonusUnits).toBe(0);

    const calcBonus = calculateOfferTotal(bonusOffer, 20);
    expect(calcBonus?.subtotal).toBe(90.8);
    expect(calcBonus?.total).toBe(90.8);
    expect(calcBonus?.bonusUnits).toBe(2);

    expect(getStockState(lowStockOffer)).toBe("low-stock");
    expect(clampOrderQuantity(lowStockOffer, 10)).toBe(2);
    expect(isOfferInStock(lowStockOffer)).toBe(true);
    expect(isOfferOrderable(chatgpt, lowStockOffer)).toBe(true);
    expect(isOfferOrderable(chatgpt, unpricedOffer)).toBe(false);
    expect(getCompareAtSavingsPercent(youtubeMonthly)).toBe(17);
  });
});

describe("assets", () => {
  it("returns app SVG logos and images independently", () => {
    const app = getApp("spotify");
    const logo = getLogo("spotify", "en");
    if (!app || !logo) throw new Error("Expected app and logo are missing.");

    expect(logo.format).toBe("image/svg+xml");
    expect(logo.svg).toContain("<svg");
    expect(logo.svg).toContain(app.brand.monogram);
    expect(logo.dataUri).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
    expect(getAppAssets("spotify", "en")?.images).toHaveLength(1);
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
  it("formats prices and durations including hour units", () => {
    expect(formatPrice({ amount: 25, currency: "SAR" }, "en")).toContain("25");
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
  it("accepts the starter catalog", () => {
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
              price: { amount: -1, currency: "sar" },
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
