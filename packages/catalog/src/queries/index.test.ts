import { describe, expect, it } from "vitest";
import { starterCatalog } from "../data/catalog.js";
import {
  createLogoSvg,
  filterApps,
  formatDuration,
  formatPrice,
  getApp,
  getAppAssets,
  getImages,
  getLogo,
  getSubscription,
  getSubscriptions,
  validateCatalog,
} from "../index.js";

describe("apps", () => {
  it("provides a complete 61-app demo catalog with priced plans", () => {
    expect(starterCatalog.isDemo).toBe(true);
    expect(starterCatalog.apps).toHaveLength(61);
    expect(new Set(starterCatalog.apps.map((app) => app.order)).size).toBe(61);
    expect(starterCatalog.categories.map((category) => category.id)).not.toContain(
      "gaming",
    );
    expect(
      starterCatalog.apps.some((app) => app.categoryId === "gaming"),
    ).toBe(false);
    for (const app of starterCatalog.apps) {
      expect(app.details?.format).toBe("markdown");
      expect(app.assets?.images).toHaveLength(1);
      expect(app.subscriptions).toHaveLength(3);
      expect(new Set(app.subscriptions.map((plan) => plan.id)).size).toBe(3);
      for (const subscription of app.subscriptions) {
        expect(subscription.price?.currency).toBe("SAR");
        expect(subscription.compareAtPrice?.amount).toBeGreaterThan(
          subscription.price?.amount ?? 0,
        );
        expect(subscription.details?.format).toBe("markdown");
        expect(subscription.terms?.format).toBe("markdown");
      }
    }
    expect(validateCatalog(starterCatalog)).toEqual([]);
  });

  it("filters by category and searches Arabic and English content", () => {
    expect(
      filterApps(starterCatalog.apps, {
        categoryId: "ai",
        query: "شات جي بي تي",
      }).map((app) => app.id),
    ).toEqual(["chatgpt-plus"]);
    expect(
      filterApps(starterCatalog.apps, { query: "Spotify" }).map(
        (app) => app.id,
      ),
    ).toEqual(["spotify"]);
  });

  it("excludes drafts unless requested", () => {
    const app = getApp("claude-pro");
    if (!app) throw new Error("Expected starter app is missing.");

    const apps = [app, { ...app, id: "draft-app", status: "draft" as const }];
    expect(filterApps(apps)).toHaveLength(1);
    expect(filterApps(apps, { includeDrafts: true })).toHaveLength(2);
  });
});

describe("subscriptions", () => {
  it("returns subscriptions with their app context", () => {
    const app = getApp("spotify");
    if (!app) throw new Error("Expected starter app is missing.");

    const subscription = {
      id: "monthly",
      name: { ar: "شهر واحد", en: "One month" },
      duration: { value: 1, unit: "month" as const },
      price: { amount: 25, currency: "SAR" },
      status: "active" as const,
      order: 1,
    };
    const catalog = {
      ...starterCatalog,
      apps: [
        { ...app, status: "active" as const, subscriptions: [subscription] },
      ],
    };

    expect(getSubscriptions({ appSlug: "spotify" }, catalog)).toEqual([
      {
        ...subscription,
        appId: app.id,
        appSlug: app.slug,
        appName: app.name,
      },
    ]);
    expect(getSubscription("spotify", "monthly", catalog)?.price).toEqual({
      amount: 25,
      currency: "SAR",
    });
    expect(getSubscription("spotify", "missing", catalog)).toBeUndefined();
    expect(getSubscriptions()).toHaveLength(183);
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
  it("formats prices and durations with localized unit labels", () => {
    expect(formatPrice({ amount: 25, currency: "SAR" }, "en")).toContain("25");
    expect(
      formatPrice({ amount: 25, currency: "not-a-code" }, "en"),
    ).toBeUndefined();
    expect(
      formatDuration({ value: 2, unit: "month" }, "en", (unit) => `${unit}s`),
    ).toBe("2 months");
    expect(
      formatDuration({ value: 0, unit: "month" }, "en", () => "months"),
    ).toBeUndefined();
  });
});

describe("validation", () => {
  it("accepts the starter catalog", () => {
    expect(validateCatalog(starterCatalog)).toEqual([]);
  });

  it("reports invalid references, terms, and assets", () => {
    const app = getApp("chatgpt-plus");
    if (!app) throw new Error("Expected starter app is missing.");

    const invalidCatalog = {
      ...starterCatalog,
      apps: [
        {
          ...app,
          status: "active" as const,
          categoryId: "missing-category",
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
              name: "One month",
              duration: { value: 0, unit: "month" as const },
              price: { amount: -1, currency: "sar" },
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
        "invalid-logo-svg",
        "duplicate-image-id",
        "empty-image-src",
        "invalid-image-dimension",
        "invalid-price",
        "invalid-currency",
        "invalid-duration",
      ]),
    );
  });
});
