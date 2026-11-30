# @mulverse/catalog

Typed, framework-independent data and queries for store apps, subscriptions, and assets.

## Structure

Each app owns its localized information, subscriptions, and assets. Shared types, validation, formatting, and query logic stay centralized.

```text
src/
├── apps/
│   ├── <slug>/
│   │   ├── app.ts
│   │   ├── subscriptions.ts
│   │   ├── index.ts
│   │   └── assets/
│   │       ├── logo.ts
│   │       └── images.ts
│   └── index.ts
├── data/
│   ├── categories.ts
│   └── catalog.ts
├── queries/
│   └── index.ts
├── shared/
│   ├── assets/
│   ├── currency.ts
│   ├── format.ts
│   ├── types.ts
│   └── validate.ts
└── index.ts
```

App and subscription details use localized Markdown. Optional attributes and image lists let each app define only the fields it needs. Keep app-specific content in its folder; add shared logic only when more than one app needs it.

## Use focused entry points

```ts
import { getApps } from "@mulverse/catalog/apps";
import { getSubscriptions } from "@mulverse/catalog/subscriptions";
import { getImages, getLogo } from "@mulverse/catalog/assets";
import { logoSvg } from "@mulverse/catalog/apps/figma/assets/logo";

const apps = getApps({ categoryId: "ai" });
const plans = getSubscriptions({ appSlug: "chatgpt-plus" });
const logo = getLogo("chatgpt-plus", "ar");
const images = getImages("chatgpt-plus");
```

The root entry point re-exports the same queries and concise types such as `App`, `Subscription`, `Price`, `Duration`, `Markdown`, and `Image`. `getLogo` returns SVG markup and an `<img>`-ready data URI. `getImages` returns `undefined` for an unknown app and an empty array when the app has no images.

Each app has its own `assets/logo.ts`. The current files contain temporary monogram SVG placeholders, not official brand artwork. Replace a placeholder with an approved SVG source when the licensed logo is provided; do not copy artwork into the package without its usage rights.

Example localized Markdown in an app or subscription:

```ts
details: {
  format: "markdown",
  content: {
    ar: `### كيف يعمل
يعرض هذا الاشتراك تفاصيل التفعيل والميزات المتاحة.

### المميزات الرئيسية
- مدة التفعيل: شهر واحد
- دعم عربي وإنجليزي`,
    en: `### How it works
This subscription describes its activation and included features.

### Key features
- One-month activation
- Arabic and English support`,
  },
}
```

The store renders these localized documents with `markdown-it`; raw HTML is disabled so
catalog content remains safe to render while preserving headings, paragraphs, lists, and links.

The catalog contains 70 fictional demo listings with three sample plans per app. Prices are illustrative SAR values for storefront development only; they are not real offers, and the checkout does not create orders or collect payments. Each listing has a generated SVG preview and a temporary monogram logo. Replace demo content only with approved offer details and licensed brand artwork.
