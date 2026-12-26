import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { matchRegisteredProduct } from "./brand-match.js";
import { normalizeAndSanitizeOffer } from "./normalizer.js";
import type { SupplierOfferRecord } from "./types.js";

function normalize(name: string) {
  return normalizeAndSanitizeOffer({
    id: "example",
    supplier_account_id: "example",
    external_product_id: "offer",
    name,
    wholesale_cost: "1",
    wholesale_currency: "USD",
    stock_kind: "on_demand",
    is_available: true,
    activation_mode: "unspecified",
    price_per: 1,
    min_quantity: 1,
    is_excluded: false,
  } satisfies SupplierOfferRecord);
}

describe("registered product matching", () => {
  it("matches a whole product name with plan qualifiers", () => {
    assert.equal(matchRegisteredProduct("Netflix Premium 1 Month"), "netflix");
    assert.equal(matchRegisteredProduct("ChatGPT Plus 30 days"), "chatgpt");
    assert.equal(matchRegisteredProduct("Spotify Premium"), "spotify");
    assert.equal(matchRegisteredProduct("Notion Plus Annual"), "notion");
  });

  it("accepts the reviewed Arabic spellings of registered names", () => {
    assert.equal(matchRegisteredProduct("نتفلكس بريميوم شهر"), "netflix");
    assert.equal(matchRegisteredProduct("كلود برو"), "claude");
    assert.equal(matchRegisteredProduct("شات جي بي تي بلس"), "chatgpt");
  });

  it("does not infer a brand from unrelated words in a longer title", () => {
    assert.equal(matchRegisteredProduct("Netflix gift card 50 USD"), null);
    assert.equal(matchRegisteredProduct("Compatible with ChatGPT"), null);
    assert.equal(matchRegisteredProduct("Generic Hosting Package"), null);
    assert.equal(matchRegisteredProduct("1 Month Premium"), null);
  });

  it("does not let ambiguous aliases decide a brand", () => {
    assert.equal(matchRegisteredProduct("Max"), null);
    assert.equal(matchRegisteredProduct("Express"), null);
  });

  it("falls back to the registry when no hand-written brand rule matches", () => {
    assert.equal(normalize("Figma Pro 1 Month").matchedProductSlug, "figma");
    assert.equal(normalize("Notion Plus Annual").matchedProductSlug, "notion");
    assert.equal(
      normalize("Netflix Premium 1 Month").matchedProductSlug,
      "netflix",
    );
    assert.equal(normalize("Unknown Product XYZ").matchedProductSlug, null);
  });
});
