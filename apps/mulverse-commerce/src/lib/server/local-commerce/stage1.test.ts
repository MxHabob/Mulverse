import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SupplierOfferRecord } from '@mulverse/sdk';
import { normalizeAndSanitizeOffer, stripSupplierLeakage } from './normalizer.js';
import { computeLocalOfferQuote, createDefaultFxRates, createDefaultLaunchCampaign } from './pricing.js';
import { isAllowedReadOnlySupplierPath } from './supplier-clients.js';

function mockOffer(partial: Partial<SupplierOfferRecord>): SupplierOfferRecord {
  const now = new Date().toISOString();
  return {
    id: partial.id ?? 'offer-1',
    supplier_account_id: partial.supplier_account_id ?? 'acc-1',
    external_product_id: partial.external_product_id ?? 'ext-1',
    name: partial.name ?? 'Sample Offer',
    description: partial.description ?? null,
    category_hint: partial.category_hint ?? null,
    product_classification: partial.product_classification ?? 'standard_digital',
    wholesale_cost: partial.wholesale_cost ?? '10',
    wholesale_currency: partial.wholesale_currency ?? 'USD',
    reference_retail_price: partial.reference_retail_price ?? null,
    stock_kind: partial.stock_kind ?? 'finite',
    stock_quantity: partial.stock_quantity ?? 25,
    is_available: partial.is_available ?? true,
    duration_value: partial.duration_value ?? null,
    duration_unit: partial.duration_unit ?? null,
    warranty_kind: partial.warranty_kind ?? null,
    warranty_days: partial.warranty_days ?? null,
    warranty_summary: partial.warranty_summary ?? null,
    activation_mode: partial.activation_mode ?? 'instant_code',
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

describe('Stage 1 — Local Commerce Normalizer, Sanitizer & Pricing Engine', () => {
  it('separates ChatGPT/Claude/Gemini/Grok/Cursor/Kimi API keys strictly from consumer subscriptions (title + description)', () => {
    // ChatGPT consumer subscription stays under chatgpt
    const gptPlus = normalizeAndSanitizeOffer(
      mockOffer({ name: 'ChatGPT Plus 1 Month Private Account Full Warranty' }),
    );
    assert.equal(gptPlus.matchedProductSlug, 'chatgpt');
    assert.equal(gptPlus.isApiProduct, false);
    assert.equal(gptPlus.warrantyKind, 'full');

    // Offer titled ChatGPT whose description talks about API Key & Base URL routes strictly to api-gpt!
    const gptKeyInDesc = normalizeAndSanitizeOffer(
      mockOffer({
        name: 'ChatGPT $50 Balance 1 Month',
        description: 'OpenAI-compatible API key with custom Base URL endpoint for GPT-5 and Codex.',
      }),
    );
    assert.equal(gptKeyInDesc.matchedProductSlug, 'api-gpt');
    assert.equal(gptKeyInDesc.isApiProduct, true);
    assert.equal(gptKeyInDesc.creditAmount, 50);

    // Claude API routes strictly to anthropic-api (distinct from claude consumer subs)
    const claudeApi = normalizeAndSanitizeOffer(
      mockOffer({ name: 'Claude API $100 1 Month Full Warranty', description: 'Supports Claude Sonnet and Opus.' }),
    );
    assert.equal(claudeApi.matchedProductSlug, 'anthropic-api');
    assert.equal(claudeApi.isApiProduct, true);

    const claudeSub = normalizeAndSanitizeOffer(mockOffer({ name: 'Claude Pro 1 Month Upgrade Own Email' }));
    assert.equal(claudeSub.matchedProductSlug, 'claude');
    assert.equal(claudeSub.isApiProduct, false);

    // False-positive API guards: Discord Nitro Token & Outlook Graph API stay non-API!
    const discordToken = normalizeAndSanitizeOffer(mockOffer({ name: 'Discord Nitro 1M Token' }));
    assert.equal(discordToken.matchedProductSlug, 'discord');
    assert.equal(discordToken.isApiProduct, false);

    const outlookOauth = normalizeAndSanitizeOffer(mockOffer({ name: 'Hotmail [IMAP/POP3/GRAPH API] OAuth2' }));
    assert.equal(outlookOauth.matchedProductSlug, 'outlook');
    assert.equal(outlookOauth.isApiProduct, false);
  });

  it('strips supplier links/branding while preserving technical model specs and switching info', () => {
    const rawDesc =
      'Vibi · All-in-One API Distributor. Qwen API for creating multilingual content, text summarization, and programming support. Featured model · Qwen 3.8 Max. Can switch to DeepSeek when the group locks. Website · https://vibi.top Announcement channel · https://t.me/vibiapi Support · Click Support in the bot and send the order code';
    const qwen = normalizeAndSanitizeOffer(
      mockOffer({
        name: 'API Qwen $10 for 1 month with full warranty',
        description: rawDesc,
      }),
    );

    assert.equal(qwen.matchedProductSlug, 'qwen-api');
    assert.equal(qwen.isApiProduct, true);
    assert.ok(qwen.supportedModels.some((m) => /Qwen/i.test(m)));
    assert.ok(qwen.supportedModels.some((m) => /DeepSeek/i.test(m)));
    assert.ok(qwen.descriptionAr.includes('Qwen'));
    assert.ok(qwen.descriptionAr.includes('DeepSeek'));
    assert.equal(/vibi|t\.me|https?:\/\//i.test(qwen.descriptionAr), false);
    assert.equal(/vibi|t\.me|https?:\/\//i.test(qwen.descriptionEn), false);
    assert.equal(/vibi\.top|t\.me/i.test(stripSupplierLeakage(rawDesc)), false);
  });

  it('detects hidden multi-brand combos, bulk discounts, supplier promos, and excluded test items', () => {
    const hiddenCombo = normalizeAndSanitizeOffer(
      mockOffer({
        name: 'GROK UTRAL 1 MONTH',
        description: 'CURSOR + GROK SUPER | 2 IN 1 COMBO full warranty',
      }),
    );
    assert.equal(hiddenCombo.isCombo, true);
    assert.equal(hiddenCombo.offerCategory, 'combo');
    assert.deepEqual(hiddenCombo.comboBrands, ['cursor', 'grok']);

    const bulk = normalizeAndSanitizeOffer(
      mockOffer({
        name: 'Framer Pro 1 Year',
        promotions_json: JSON.stringify([{ min_quantity: 5, discount_percent: 12 }]),
      }),
    );
    assert.equal(bulk.matchedProductSlug, 'framer');
    assert.equal(bulk.offerCategory, 'bulk_discount');
    assert.equal(bulk.bulkDiscounts[0]?.minQuantity, 5);

    const noWar = normalizeAndSanitizeOffer(mockOffer({ name: 'Canva Pro 1 Year KBH' }));
    assert.equal(noWar.warrantyKind, 'none');
    assert.equal(noWar.warrantyLabelAr, 'بدون ضمان');

    const synth = normalizeAndSanitizeOffer(mockOffer({ name: 'Sales API test' }));
    assert.equal(synth.offerCategory, 'excluded');
  });

  it('calculates 1 USD = 550 YER with 20% official retail price vs 10% launch promo price', () => {
    const fxRates = createDefaultFxRates();
    const campaign = createDefaultLaunchCampaign();

    // $10 wholesale = 5,500 YER cost -> 20% official = 6,600 YER, 10% launch = 6,050 YER
    const q = computeLocalOfferQuote({
      wholesaleCost: 10,
      wholesaleCurrency: 'USD',
      productSlug: 'qwen-api',
      fxRates,
      campaign,
    });
    assert.equal(q.usdToYer, 550);
    assert.equal(q.baseCostYer, 5500);
    assert.equal(q.officialPriceYer, 6600);
    assert.equal(q.sellPriceYer, 6050);
    assert.equal(q.netProfitYer, 550);
    assert.equal(q.launchCampaignActive, true);
    assert.ok(q.savingsPercent >= 8);

    // When launch campaign is turned OFF, sell price equals official 20% price (6,600 YER)
    const qOff = computeLocalOfferQuote({
      wholesaleCost: 10,
      wholesaleCurrency: 'USD',
      productSlug: 'qwen-api',
      fxRates,
      campaign: { ...campaign, enabled: false },
    });
    assert.equal(qOff.launchCampaignActive, false);
    assert.equal(qOff.sellPriceYer, 6600);
    assert.equal(qOff.netProfitYer, 1100);
  });

  it('unconditionally blocks purchase/mutation paths in supplier clients', () => {
    assert.equal(isAllowedReadOnlySupplierPath('canboso', '/api/v2/telegram-buyer/products'), true);
    assert.equal(isAllowedReadOnlySupplierPath('canboso', '/api/v2/telegram-buyer/orders'), false);
    assert.equal(isAllowedReadOnlySupplierPath('store_bat', '/api/reseller/purchase'), false);
    assert.equal(isAllowedReadOnlySupplierPath('sajid_official', '/api/v1/products'), true);
    assert.equal(isAllowedReadOnlySupplierPath('sajid_official', '/api/v1/order'), false);
  });
});
