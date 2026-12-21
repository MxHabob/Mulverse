import { describe, expect, it } from "vitest";
import type { Catalog, Warranty } from "./types.js";
import { validateCatalog } from "./validate.js";

function catalogWithWarranty(warranty: Warranty): Catalog {
  return {
    categories: [
      {
        id: "ai",
        name: { ar: "الذكاء الاصطناعي", en: "AI" },
        accent: "#2563eb",
        kind: "apps",
        order: 0,
      },
    ],
    apps: [
      {
        id: "app-test",
        slug: "test-app",
        name: "Test App",
        description: { ar: "وصف", en: "Desc" },
        categoryId: "ai",
        featured: false,
        order: 0,
        status: "active",
        brand: { monogram: "TE", background: "#111111", foreground: "#ffffff" },
        searchTerms: [],
        subscriptions: [
          {
            id: "sub-test",
            name: "Plan",
            price: { amount: 1000, currency: "YER" },
            warranty,
            status: "active",
            order: 0,
          },
        ],
      },
    ],
  };
}

describe("validateCatalog warranty", () => {
  it("allows limited warranty with an explicit localized label when duration is unspecified", () => {
    const issues = validateCatalog(
      catalogWithWarranty({
        kind: "limited",
        label: { ar: "ضمان استبدال", en: "Replacement warranty" },
      }),
    );
    expect(issues).toEqual([]);
  });

  it("rejects limited warranty missing both duration and label", () => {
    const issues = validateCatalog(
      catalogWithWarranty({
        kind: "limited",
      }),
    );
    expect(
      issues.some(
        (issue) => issue.code === "limited-warranty-missing-duration",
      ),
    ).toBe(true);
  });
});
