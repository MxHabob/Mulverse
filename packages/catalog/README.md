# @mulverse/catalog

Typed, framework-independent data model, builders, pricing calculators, validation, and queries for Mulverse Store apps, subscriptions, and API credit keys.

## Architecture

Each canonical app lives in its own folder under `src/apps/<folder>/` with localized info, structured offers/plans, and assets. Shared types, builders, validation, pricing, formatting, and query helpers stay centralized and zero-dependency.

```text
src/
├── apps/
│   ├── <folder>/
│   │   ├── app.ts            # AppInfo, aliases, offerGroups, searchTerms
│   │   ├── subscriptions.ts  # Offers with price, duration, warranty, stock, bulkDiscounts
│   │   ├── index.ts
│   │   └── assets/
│   └── index.ts              # Canonical app registry (56 deduplicated apps)
├── data/
│   ├── categories.ts         # 8 categories including `api` (API Keys & Credits)
│   └── catalog.ts
├── queries/
│   ├── index.ts              # Cached search, alias lookup, filtering
│   └── index.test.ts
├── shared/
│   ├── builders.ts           # Ergonomic typed builders (price, duration, warranty, stock, bulk)
│   ├── pricing.ts            # Stock state, clamping, bulk discount & total calculator
│   ├── types.ts              # Canonical App, OfferGroup, Subscription, Warranty, Stock, BulkDiscount
│   ├── validate.ts           # Full structural & commercial invariant checks
│   ├── currency.ts
│   └── format.ts
└── index.ts
```

## Canonical Consolidation & Aliases

Parent brands (`ChatGPT`, `YouTube`, `Claude`, `Adobe`, `Proton`, `Spotify`, `Canva`, `Coursera`, `Notion`) are represented once as canonical apps with optional `offerGroups` inside their details. Legacy slugs (e.g., `chatgpt-plus`, `youtube-music`, `adobe-photoshop`, `openai-api`) are listed in `aliases` and transparently resolved by `getApp()` and `getSubscriptions()`.

## Authoring / Updating an Offer

Use the typed builders from `@mulverse/catalog` (`shared/builders.ts`) so new offers remain compact and type-checked:

```ts
import {
  duration,
  fullWarranty,
  limitedStock,
  percentDiscount,
  price,
} from "@mulverse/catalog";

const offer = {
  id: "plus-vip-gpay-1m",
  groupId: "plus",
  name: { ar: "GPT Plus Gpay — ضمان كامل", en: "GPT Plus Gpay — Full Warranty" },
  duration: duration(1, "month"),
  price: price(5, "USD"),
  warranty: fullWarranty(),
  stock: limitedStock(168, 10),
  bulkDiscounts: [percentDiscount(5, 1), percentDiscount(100, 5.2)],
  badges: ["vip"],
  status: "active",
  dataOrigin: "supplier-reference",
  order: 1,
};
```

## Validation & Pricing Helpers

- `validateCatalog(catalog)` checks slugs, alias collisions, offer group references, currencies, durations, warranties, stock thresholds, quantity bounds, and bulk discount tiers.
- `calculateOfferTotal(offer, quantity)` computes subtotal, applicable percentage or bonus-unit bulk discount, net total, and delivered quantity.
- `getStockState(stock)` classifies stock into `in-stock`, `low-stock`, `unlimited`, `available`, `out-of-stock`, or `unknown`.
