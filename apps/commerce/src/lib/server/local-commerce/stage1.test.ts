import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupplierOfferRecord } from "#lib/commerce-sdk/index.js";
import {
  normalizeAndSanitizeOffer,
  stripSupplierLeakage,
} from "./normalizer.js";
import {
  computeLocalOfferQuote,
  createDefaultFxRates,
  createDefaultLaunchCampaign,
} from "./pricing.js";
import { buildApprovedStorefrontCatalog } from "./store.js";
import { isAllowedReadOnlySupplierPath } from "./supplier-clients.js";
import type { LocalCommerceStoreData } from "./types.js";

function mockOffer(partial: Partial<SupplierOfferRecord>): SupplierOfferRecord {
  const now = new Date().toISOString();
  return {
    id: partial.id ?? "offer-1",
    supplier_account_id: partial.supplier_account_id ?? "acc-1",
    external_product_id: partial.external_product_id ?? "ext-1",
    name: partial.name ?? "Sample Offer",
    description: partial.description ?? null,
    category_hint: partial.category_hint ?? null,
    product_classification:
      partial.product_classification ?? "standard_digital",
    wholesale_cost: partial.wholesale_cost ?? "10",
    wholesale_currency: partial.wholesale_currency ?? "USD",
    reference_retail_price: partial.reference_retail_price ?? null,
    stock_kind: partial.stock_kind ?? "finite",
    stock_quantity: partial.stock_quantity ?? 25,
    is_available: partial.is_available ?? true,
    duration_value: partial.duration_value ?? null,
    duration_unit: partial.duration_unit ?? null,
    warranty_kind: partial.warranty_kind ?? null,
    warranty_days: partial.warranty_days ?? null,
    warranty_summary: partial.warranty_summary ?? null,
    activation_mode: partial.activation_mode ?? "instant_code",
    delivery_mode: partial.delivery_mode ?? null,
    price_per: partial.price_per ?? 1,
    min_quantity: partial.min_quantity ?? 1,
    max_quantity: partial.max_quantity ?? null,
    promotions_json: partial.promotions_json ?? null,
    requirements_json: partial.requirements_json ?? null,
    is_excluded: partial.is_excluded ?? false,
    exclusion_reason: partial.exclusion_reason ?? null,
    first_seen_at: now,
    last_seen_at: now,
    ...partial,
  };
}

describe("Stage 1 — Local Commerce Normalizer, Sanitizer & Pricing Engine", () => {
  it("separates ChatGPT/Claude/Gemini/Grok/Cursor/Kimi API keys strictly from consumer subscriptions (title + description)", () => {
    // ChatGPT consumer subscription stays under chatgpt
    const gptPlus = normalizeAndSanitizeOffer(
      mockOffer({ name: "ChatGPT Plus 1 Month Private Account Full Warranty" }),
    );
    assert.equal(gptPlus.matchedProductSlug, "chatgpt");
    assert.equal(gptPlus.isApiProduct, false);
    assert.equal(gptPlus.warrantyKind, "full");

    // Offer titled ChatGPT whose description talks about API Key & Base URL routes strictly to api-gpt!
    const gptKeyInDesc = normalizeAndSanitizeOffer(
      mockOffer({
        name: "ChatGPT $50 Balance 1 Month",
        description:
          "OpenAI-compatible API key with custom Base URL endpoint for GPT-5 and Codex.",
      }),
    );
    assert.equal(gptKeyInDesc.matchedProductSlug, "api-gpt");
    assert.equal(gptKeyInDesc.isApiProduct, true);
    assert.equal(gptKeyInDesc.creditAmount, 50);

    // Claude API routes strictly to anthropic-api (distinct from claude consumer subs)
    const claudeApi = normalizeAndSanitizeOffer(
      mockOffer({
        name: "Claude API $100 1 Month Full Warranty",
        description: "Supports Claude Sonnet and Opus.",
      }),
    );
    assert.equal(claudeApi.matchedProductSlug, "anthropic-api");
    assert.equal(claudeApi.isApiProduct, true);

    const claudeSub = normalizeAndSanitizeOffer(
      mockOffer({ name: "Claude Pro 1 Month Upgrade Own Email" }),
    );
    assert.equal(claudeSub.matchedProductSlug, "claude");
    assert.equal(claudeSub.isApiProduct, false);

    // Cursor Pool (Extension) routes strictly to `cursor` under `cursor-pool` tab,
    // while pure developer API keys ("product is an API, not an account") route strictly to `cursor-api`!
    const cursorPool = normalizeAndSanitizeOffer(
      mockOffer({
        name: "API Cursor Pro 700 chats 30D full warranty",
        description:
          "Cursor AI Pro Package (30-Day Package) - 700 Requests. This is an optimized Cursor Pool package, pre-integrated through the Extension. Account login used via supported Extension.",
      }),
    );
    assert.equal(cursorPool.matchedProductSlug, "cursor");
    assert.equal(cursorPool.isApiProduct, false);
    assert.equal(cursorPool.groupId, "cursor-pool");
    assert.ok(cursorPool.usageLimitAr?.includes("700"));

    const cursorPureApi = normalizeAndSanitizeOffer(
      mockOffer({
        name: "API Cursor Pro 400 Credits/day 1 month full warranty",
        description:
          "Api Cursor Pro valid for 1 month. Credit: 400 credits/day. Note: The product is an API, not an account, does not support refunds if purchased by mistake.",
      }),
    );
    assert.equal(cursorPureApi.matchedProductSlug, "cursor-api");
    assert.equal(cursorPureApi.isApiProduct, true);
    assert.ok(cursorPureApi.importantNoticeAr?.includes("مفتاح API"));

    // False-positive API guards: Discord Nitro Token & Outlook Graph API stay non-API!
    const discordToken = normalizeAndSanitizeOffer(
      mockOffer({ name: "Discord Nitro 1M Token" }),
    );
    assert.equal(discordToken.matchedProductSlug, "discord");
    assert.equal(discordToken.isApiProduct, false);

    const outlookOauth = normalizeAndSanitizeOffer(
      mockOffer({ name: "Hotmail [IMAP/POP3/GRAPH API] OAuth2" }),
    );
    assert.equal(outlookOauth.matchedProductSlug, "outlook");
    assert.equal(outlookOauth.isApiProduct, false);
  });

  it("strips supplier links/branding while preserving technical model specs and switching info", () => {
    const rawDesc =
      "Vibi · All-in-One API Distributor. Qwen API for creating multilingual content, text summarization, and programming support. Featured model · Qwen 3.8 Max. Can switch to DeepSeek when the group locks. Website · https://vibi.top Announcement channel · https://t.me/vibiapi Support · Click Support in the bot and send the order code";
    const qwen = normalizeAndSanitizeOffer(
      mockOffer({
        name: "API Qwen $10 for 1 month with full warranty",
        description: rawDesc,
      }),
    );

    assert.equal(qwen.matchedProductSlug, "qwen-api");
    assert.equal(qwen.isApiProduct, true);
    assert.ok(qwen.supportedModels.some((m) => /Qwen/i.test(m)));
    assert.ok(qwen.supportedModels.some((m) => /DeepSeek/i.test(m)));
    assert.ok(qwen.descriptionAr.includes("Qwen"));
    assert.ok(qwen.descriptionAr.includes("DeepSeek"));
    assert.equal(/vibi|t\.me|https?:\/\//i.test(qwen.descriptionAr), false);
    assert.equal(/vibi|t\.me|https?:\/\//i.test(qwen.descriptionEn), false);
    assert.equal(/vibi\.top|t\.me/i.test(stripSupplierLeakage(rawDesc)), false);
  });

  it("detects hidden multi-brand combos, bulk discounts, supplier promos, and excluded test items", () => {
    const hiddenCombo = normalizeAndSanitizeOffer(
      mockOffer({
        name: "GROK UTRAL 1 MONTH",
        description: "CURSOR + GROK SUPER | 2 IN 1 COMBO full warranty",
      }),
    );
    assert.equal(hiddenCombo.isCombo, true);
    assert.equal(hiddenCombo.offerCategory, "combo");
    assert.deepEqual(hiddenCombo.comboBrands, ["cursor", "grok"]);

    const bulk = normalizeAndSanitizeOffer(
      mockOffer({
        name: "Framer Pro 1 Year",
        promotions_json: JSON.stringify([
          { min_quantity: 5, discount_percent: 12 },
        ]),
      }),
    );
    assert.equal(bulk.matchedProductSlug, "framer");
    assert.equal(bulk.offerCategory, "bulk_discount");
    assert.equal(bulk.bulkDiscounts[0]?.minQuantity, 5);

    const noWar = normalizeAndSanitizeOffer(
      mockOffer({ name: "Canva Pro 1 Year KBH" }),
    );
    assert.equal(noWar.warrantyKind, "none");
    assert.equal(noWar.warrantyLabelAr, "بدون ضمان");

    // Undeclared warranty MUST also display strictly "بدون ضمان" (NEVER "غير محدد من المورد")
    const undeclaredWar = normalizeAndSanitizeOffer(
      mockOffer({ name: "Canva Pro 3 Years Upgrade" }),
    );
    assert.equal(undeclaredWar.warrantyLabelAr, "بدون ضمان");
    assert.equal(undeclaredWar.warrantyLabelAr.includes("المورد"), false);
    assert.ok(undeclaredWar.usageGuideAr.includes("ترقية على حسابك الشخصي"));

    // Arabic token wording uses "50 مليون توكن" instead of scrambled "50M", and never exposes "حساب رقمي"
    const deepseek50m = normalizeAndSanitizeOffer(
      mockOffer({
        name: "DeepSeek API 50M Tokens 2 Days",
        description: "Supports DeepSeek and Kimi.",
      }),
    );
    assert.equal(deepseek50m.matchedProductSlug, "deepseek-api");
    assert.ok(deepseek50m.titleAr.includes("50 مليون توكن"));
    assert.ok(deepseek50m.usageGuideAr.includes("مفتاح / رصيد API"));

    // Consumer ChatGPT PRO mentioning $100 MUST NOT get USD API creditValue or "حساب رقمي"
    const chatgptPro = normalizeAndSanitizeOffer(
      mockOffer({
        name: "ChatGPT PRO $100 1 Month",
        description: "Private ChatGPT Pro account.",
      }),
    );
    assert.equal(chatgptPro.matchedProductSlug, "chatgpt");
    assert.equal(chatgptPro.isApiProduct, false);
    assert.equal(chatgptPro.creditAmount, null);
    assert.equal(chatgptPro.accountTypeAr?.includes("حساب رقمي"), false);
    assert.ok(chatgptPro.usageGuideAr.includes("حساب خاص"));

    // DeepSeek case-duplicate + redundant parent model cleanup ("Deepseek", "DeepSeek", "DeepSeek V4.1 Flash", "Qwen")
    const ds30 = normalizeAndSanitizeOffer(
      mockOffer({
        name: "Deepseek API $30 1 month full warranty",
        description:
          "DeepSeek API featured model DeepSeek V4.1 Flash. Can switch to Qwen.",
      }),
    );
    assert.deepEqual(ds30.supportedModels, ["DeepSeek V4.1 Flash", "Qwen"]);

    // Misspelled & new V4 flagship supplier offers cleanly recover into their official Mulverse brands
    const codex100m = normalizeAndSanitizeOffer(
      mockOffer({ name: "100M Credit ZAPI Codex 1 Day" }),
    );
    assert.equal(codex100m.matchedProductSlug, "codex-api");
    assert.equal(codex100m.isApiProduct, true);
    assert.equal(codex100m.groupId, "token-packs");
    assert.equal(codex100m.durationValue, 1);
    assert.equal(codex100m.durationUnit, "day");

    // "10M / 1 ngày" MUST parse as 10M tokens + 1 day (NEVER 10 months!)
    const codex10mSlash = normalizeAndSanitizeOffer(
      mockOffer({ name: "API Codex · Đối tác 1 · 10M / 1 ngày" }),
    );
    assert.equal(codex10mSlash.matchedProductSlug, "codex-api");
    assert.equal(codex10mSlash.groupId, "token-packs");
    assert.equal(codex10mSlash.durationValue, 1);
    assert.equal(codex10mSlash.durationUnit, "day");

    // USD credit titled with the word "Token" ("$200 Token") MUST stay strictly in `api-credits`, NEVER `token-packs`!
    const codexUsdTokenTitle = normalizeAndSanitizeOffer(
      mockOffer({
        name: "API Codex / Claude / Deepseek $200 Token 1 month full warranty",
      }),
    );
    assert.equal(codexUsdTokenTitle.matchedProductSlug, "codex-api");
    assert.equal(codexUsdTokenTitle.creditCurrency, "USD");
    assert.equal(codexUsdTokenTitle.creditAmount, 200);
    assert.equal(codexUsdTokenTitle.groupId, "api-credits");

    // Trailing dollar credit ("200$ 1 tháng") MUST parse as $200, NOT "$1"!
    const codex200 = normalizeAndSanitizeOffer(
      mockOffer({ name: "API Codex Astra 200$ 1 tháng bhf" }),
    );
    assert.equal(codex200.matchedProductSlug, "codex-api");
    assert.equal(codex200.creditAmount, 200);
    assert.equal(codex200.creditCurrency, "USD");
    assert.equal(codex200.groupId, "api-credits");

    // Codex OTP phone rental MUST NOT route into codex-api
    const codexOtp = normalizeAndSanitizeOffer(
      mockOffer({ name: "[CDK] Rent OTP Codex/GPT Number 30D full warranty" }),
    );
    assert.notEqual(codexOtp.matchedProductSlug, "codex-api");

    // GitHub Student Pack stays in github-education; general GitHub Pro / Copilot routes to github
    assert.equal(
      normalizeAndSanitizeOffer(
        mockOffer({ name: "GitHub Student Developer Pack" }),
      ).matchedProductSlug,
      "github-education",
    );
    assert.equal(
      normalizeAndSanitizeOffer(
        mockOffer({ name: "GitHub Copilot Pro 1 Year" }),
      ).matchedProductSlug,
      "github",
    );

    // Google Antigravity routes cleanly to `antigravity`, while `(NO Antigravity)` stays in `veo3`
    assert.equal(
      normalizeAndSanitizeOffer(
        mockOffer({
          name: "Slot Antigravity Ultra x20 + Gemini Ultra 1 month",
        }),
      ).matchedProductSlug,
      "antigravity",
    );
    assert.equal(
      normalizeAndSanitizeOffer(
        mockOffer({
          name: "VEO3 (NO Antigravity) x20 Ultra 25k Credit SLOT 30 DAYS",
        }),
      ).matchedProductSlug,
      "veo3",
    );

    // New flagship brands (Gaming, Dev/Cloud, Arabic, VPN, Design)
    assert.equal(
      normalizeAndSanitizeOffer(mockOffer({ name: "Steam Account" }))
        .matchedProductSlug,
      "steam",
    );
    assert.equal(
      normalizeAndSanitizeOffer(
        mockOffer({ name: "Hostinger Unlimited Plan (12M)" }),
      ).matchedProductSlug,
      "hostinger",
    );
    assert.equal(
      normalizeAndSanitizeOffer(
        mockOffer({ name: "ALIGHT MOTION PREMIUM 1 YEAR" }),
      ).matchedProductSlug,
      "alight-motion",
    );
    assert.equal(
      normalizeAndSanitizeOffer(
        mockOffer({ name: "PureVPN 7 Days full warranty" }),
      ).matchedProductSlug,
      "purevpn",
    );
    assert.equal(
      normalizeAndSanitizeOffer(mockOffer({ name: "stc tv VIP 1 Month" }))
        .matchedProductSlug,
      "stc-tv",
    );
    assert.equal(
      normalizeAndSanitizeOffer(mockOffer({ name: "Disney+ Premium 1 Month" }))
        .matchedProductSlug,
      "disney-plus",
    );

    assert.equal(
      normalizeAndSanitizeOffer(
        mockOffer({ name: "ADMIN MS365 PREMIUM 1TB 1 YEAR" }),
      ).matchedProductSlug,
      "microsoft-365",
    );
    assert.equal(
      normalizeAndSanitizeOffer(
        mockOffer({ name: "Offer ElevanLabs 131K Credit 3 Months" }),
      ).matchedProductSlug,
      "elevenlabs",
    );
    assert.equal(
      normalizeAndSanitizeOffer(mockOffer({ name: "Wisper Flow 6M Pro" }))
        .matchedProductSlug,
      "wispr-flow",
    );
    assert.equal(
      normalizeAndSanitizeOffer(
        mockOffer({ name: "Admin Cavan Pro 50 SLOT 12M" }),
      ).matchedProductSlug,
      "canva",
    );
    assert.equal(
      normalizeAndSanitizeOffer(mockOffer({ name: "Onlyfan Account $100" }))
        .offerCategory,
      "excluded",
    );

    const synth = normalizeAndSanitizeOffer(
      mockOffer({ name: "Sales API test" }),
    );
    assert.equal(synth.offerCategory, "excluded");
  });

  it("calculates 1 USD = 550 YER, 1 SAR = 140 YER (3.93 SAR/USD) with tiered official retail (<= $8: 35%, > $8: 25%) vs 10% launch promo", () => {
    const fxRates = createDefaultFxRates();
    const campaign = createDefaultLaunchCampaign();

    // Small-ticket ($4 <= $8): 2,200 YER cost -> 35% official = 3,000 YER, 10% launch = 2,450 YER (SAR = 17.5)
    const small = computeLocalOfferQuote({
      wholesaleCost: 4,
      wholesaleCurrency: "USD",
      productSlug: "qwen-api",
      fxRates,
      campaign,
    });
    assert.equal(small.usdToYer, 550);
    assert.equal(small.sarToYer, 140);
    assert.equal(small.pricingTier, "small");
    assert.equal(small.officialMarkupPercent, 35);
    assert.equal(small.baseCostYer, 2200);
    assert.equal(small.officialPriceYer, 3000);
    assert.equal(small.sellPriceYer, 2450);
    assert.equal(small.sellPriceSar, 17.5);
    assert.equal(small.officialPriceSar, 21.5);
    assert.equal(small.launchCampaignActive, true);
    assert.ok(small.savingsPercent >= 18);

    // Large-ticket ($10 > $8): 5,500 YER cost -> 25% official = 6,900 YER, 10% launch = 6,050 YER (SAR = 43.5)
    const large = computeLocalOfferQuote({
      wholesaleCost: 10,
      wholesaleCurrency: "USD",
      productSlug: "qwen-api",
      fxRates,
      campaign,
    });
    assert.equal(large.pricingTier, "large");
    assert.equal(large.officialMarkupPercent, 25);
    assert.equal(large.baseCostYer, 5500);
    assert.equal(large.officialPriceYer, 6900);
    assert.equal(large.sellPriceYer, 6050);
    assert.equal(large.sellPriceSar, 43.5);
    assert.equal(large.netProfitYer, 550);
    assert.equal(large.launchCampaignActive, true);
    assert.ok(large.savingsPercent >= 12);

    // When launch campaign is turned OFF, small reverts to 35% (3,000 YER) and large reverts to 25% (6,900 YER)
    const smallOff = computeLocalOfferQuote({
      wholesaleCost: 4,
      wholesaleCurrency: "USD",
      productSlug: "qwen-api",
      fxRates,
      campaign: { ...campaign, enabled: false },
    });
    assert.equal(smallOff.launchCampaignActive, false);
    assert.equal(smallOff.sellPriceYer, 3000);

    const largeOff = computeLocalOfferQuote({
      wholesaleCost: 10,
      wholesaleCurrency: "USD",
      productSlug: "qwen-api",
      fxRates,
      campaign: { ...campaign, enabled: false },
    });
    assert.equal(largeOff.launchCampaignActive, false);
    assert.equal(largeOff.sellPriceYer, 6900);
    assert.equal(largeOff.netProfitYer, 1400);
  });

  it("unconditionally blocks purchase/mutation paths in supplier clients", () => {
    assert.equal(
      isAllowedReadOnlySupplierPath(
        "canboso",
        "/api/v2/telegram-buyer/products",
      ),
      true,
    );
    assert.equal(
      isAllowedReadOnlySupplierPath("canboso", "/api/v2/telegram-buyer/orders"),
      false,
    );
    assert.equal(
      isAllowedReadOnlySupplierPath("store_bat", "/api/reseller/purchase"),
      false,
    );
    assert.equal(
      isAllowedReadOnlySupplierPath("sajid_official", "/api/v1/products"),
      true,
    );
    assert.equal(
      isAllowedReadOnlySupplierPath("sajid_official", "/api/v1/order"),
      false,
    );
  });

  it("distinguishes Antigravity Admin/Family vs Seat vs API, uses Credits vs Tokens accurately, and enforces Arabic grammar & 0.25 SAR sub-10 rounding", () => {
    // 1. Admin & Family Manager Antigravity account
    const adminFam = normalizeAndSanitizeOffer(
      mockOffer({
        name: "GOOGLE ANTIGRAVITY ULTRA X20 + VEO3 25K CREDIT ADMIN FAM FULL FAM 4-SLOT 1 MONTH",
      }),
    );
    assert.equal(adminFam.matchedProductSlug, "antigravity");
    assert.equal(adminFam.isApiProduct, false);
    assert.equal(adminFam.groupId, "admin-family");
    assert.equal(adminFam.accountType, "Admin & Family Account");
    assert.equal(adminFam.accountTypeAr, "حساب Admin عائلي (إدارة الأعضاء)");
    assert.match(adminFam.usageGuideAr, /إدارة|المقاعد|الأعضاء/);
    assert.match(adminFam.shortSummaryAr, /كريدت/);
    assert.ok(!adminFam.shortSummaryAr.includes("توكن"));
    assert.ok(
      adminFam.supportedModels.includes("Veo 3") ||
        /Veo 3/.test(adminFam.descriptionAr),
    );

    // 2. Single-user Seat stays separate from Admin & Family
    const seat = normalizeAndSanitizeOffer(
      mockOffer({
        name: "Slot Antigravity Ultra x20 + veo3 10K Credit 1 Month Full Warranty",
      }),
    );
    assert.equal(seat.matchedProductSlug, "antigravity");
    assert.equal(seat.groupId, "slot-ultra");
    assert.notEqual(seat.accountType, "Admin & Family Account");
    assert.match(seat.shortSummaryAr, /10 آلاف كريدت/);
    assert.ok(!seat.shortSummaryAr.includes("توكن"));

    // 3. Pure developer Antigravity API key routes cleanly out of consumer antigravity
    const apiGuard = normalizeAndSanitizeOffer(
      mockOffer({
        name: "Antigravity API Key Bearer Token Custom Base URL Endpoint",
      }),
    );
    assert.equal(apiGuard.isApiProduct, true);
    assert.notEqual(apiGuard.matchedProductSlug, "antigravity");

    // 4. LLM API products strictly retain Tokens terminology
    const llmApi = normalizeAndSanitizeOffer(
      mockOffer({
        name: "Codex API 500K Tokens Key 1 Month",
        description: "OpenAI API key base url.",
      }),
    );
    assert.equal(llmApi.isApiProduct, true);
    assert.match(llmApi.shortSummaryAr, /توكن/);

    // 5. Arabic genitive dual durations & warranty plural grammar
    const twoMonths = normalizeAndSanitizeOffer(
      mockOffer({
        name: "ChatGPT Plus Private Account 2 Months",
        duration_value: 2,
        duration_unit: "month",
        warranty_kind: "full",
        warranty_days: 1,
      }),
    );
    assert.match(twoMonths.shortSummaryAr, /لمدة شهرين/);
    assert.match(twoMonths.warrantyLabelAr, /\(يوم واحد\)/);

    const twoDays = normalizeAndSanitizeOffer(
      mockOffer({
        name: "Netflix Shared Profile 2 Days",
        duration_value: 2,
        duration_unit: "day",
        warranty_kind: "full",
        warranty_days: 180,
      }),
    );
    assert.match(twoDays.shortSummaryAr, /لمدة يومين/);
    // Clamped strictly to offer duration (180 -> 2 days)
    assert.equal(twoDays.warrantyDays, 2);
    assert.match(twoDays.warrantyLabelAr, /\(يومان\)/);
    assert.notEqual(twoDays.groupId, "codes");

    const weekWarranty = normalizeAndSanitizeOffer(
      mockOffer({
        name: "Netflix Shared Profile 1 Month",
        duration_value: 1,
        duration_unit: "month",
        warranty_kind: "full",
        warranty_days: 7,
      }),
    );
    assert.match(weekWarranty.warrantyLabelAr, /\(7 أيام\)/);
    assert.notEqual(weekWarranty.groupId, "codes");

    const twoYears = normalizeAndSanitizeOffer(
      mockOffer({
        name: "Canva Pro Invite Own Email 2 Years",
        duration_value: 2,
        duration_unit: "year",
        warranty_kind: "full",
        warranty_days: 30,
      }),
    );
    assert.match(twoYears.shortSummaryAr, /لمدة سنتين/);
    assert.match(twoYears.warrantyLabelAr, /\(30 يومًا\)/);

    // 6. 0.25 SAR sub-10 rounding step (450 YER / 140 = 3.214 -> 3.25 SAR)
    const fxRates = createDefaultFxRates();
    const campaign = createDefaultLaunchCampaign();
    const smallSar = computeLocalOfferQuote({
      wholesaleCost: 0.5,
      wholesaleCurrency: "USD",
      fxRates,
      campaign,
    });
    assert.equal(smallSar.sellPriceYer, 450);
    assert.equal(smallSar.sellPriceSar, 3.25);

    // 7. buildApprovedStorefrontCatalog reports 0 pending changes when synced with active snapshot
    const offer = mockOffer({
      id: "offer-sync",
      name: "ChatGPT Plus 1 Month Full Warranty",
      wholesale_cost: "4",
    });
    const now = new Date().toISOString();
    const store: LocalCommerceStoreData = {
      schemaVersion: 1,
      accounts: [],
      offers: [offer],
      products: [
        {
          id: "prod-1",
          slug: "chatgpt",
          name_ar: "ChatGPT",
          name_en: "ChatGPT",
          description_ar: "وصف",
          description_en: "Desc",
          category_id: "ai",
          display_order: 1,
          status: "ready",
          is_visible: true,
          featured: true,
          product_classification: "standard_digital",
          created_at: now,
          updated_at: now,
        },
      ],
      packages: [],
      links: [],
      fxRates,
      pricingRules: [],
      launchCampaign: campaign,
      approvals: [
        {
          id: "app-1",
          productSlug: "chatgpt",
          packageSlug: "chatgpt-1m",
          primaryOfferId: "offer-sync",
          backupOfferId: null,
          includeBulkDiscounts: true,
          approved: true,
          approvedAt: now,
          updatedAt: now,
        },
      ],
      publishedSnapshots: [],
      auditEvents: [],
      lastBootstrappedAt: now,
    };
    const first = buildApprovedStorefrontCatalog(store);
    assert.equal(first.preview.changes.length, 1);
    assert.equal(first.preview.changes[0]?.change, "added");
    store.publishedSnapshots.push({
      id: "snap-1",
      version: 1,
      status: "published",
      is_active: true,
      published_at: now,
      published_by: "test",
      notes: "test",
      catalog_payload_json: JSON.stringify(first.catalog),
      diff_summary_json: "{}",
    });
    const synced = buildApprovedStorefrontCatalog(store);
    assert.equal(synced.preview.changes.length, 0);
  });
});
