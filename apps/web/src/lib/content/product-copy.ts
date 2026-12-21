import type { ProductId, ProductPlatform } from "@mulverse/content/products";
import { m } from "#lib/paraglide/messages.js";

export type ProductDomainFilter = "all" | "ai" | "operations" | "vertical";

export type ProductVisualMode = "screenshot" | "architecture";

export type LocalizedProductMeta = {
  category: () => string;
  summary: () => string;
  description: readonly [() => string, () => string];
  mediaAlt?: (() => string)[];
  domain: Exclude<ProductDomainFilter, "all">;
  visualMode: ProductVisualMode;
};

/**
 * Shared localized product metadata and visual presentation classification
 * used across the homepage ecosystem orbit and product portfolio cards.
 */
export const PRODUCT_COPY: Record<ProductId, LocalizedProductMeta> = {
  authen: {
    category: () => m.authen_category(),
    summary: () => m.authen_summary(),
    description: [
      () => m.authen_description_one(),
      () => m.authen_description_two(),
    ],
    mediaAlt: [() => m.authen_website_alt(), () => m.authen_app_alt()],
    domain: "ai",
    visualMode: "screenshot",
  },
  orbis: {
    category: () => m.orbis_category(),
    summary: () => m.orbis_summary(),
    description: [
      () => m.orbis_description_one(),
      () => m.orbis_description_two(),
    ],
    mediaAlt: [() => m.orbis_ecosystem_alt()],
    domain: "operations",
    visualMode: "architecture",
  },
  pharsy: {
    category: () => m.pharsy_category(),
    summary: () => m.pharsy_summary(),
    description: [
      () => m.pharsy_description_one(),
      () => m.pharsy_description_two(),
    ],
    domain: "operations",
    visualMode: "architecture",
  },
  safar: {
    category: () => m.safar_category(),
    summary: () => m.safar_summary(),
    description: [
      () => m.safar_description_one(),
      () => m.safar_description_two(),
    ],
    domain: "ai",
    visualMode: "architecture",
  },
  "aqar-desk": {
    category: () => m.aqar_desk_category(),
    summary: () => m.aqar_desk_summary(),
    description: [
      () => m.aqar_desk_description_one(),
      () => m.aqar_desk_description_two(),
    ],
    mediaAlt: [() => m.aqar_desk_website_alt()],
    domain: "vertical",
    visualMode: "screenshot",
  },
  painfx: {
    category: () => m.painfx_category(),
    summary: () => m.painfx_summary(),
    description: [
      () => m.painfx_description_one(),
      () => m.painfx_description_two(),
    ],
    domain: "vertical",
    visualMode: "architecture",
  },
};

export const PRODUCT_PLATFORM_LABELS: Record<ProductPlatform, () => string> = {
  Web: () => m.platform_web(),
  Desktop: () => m.platform_desktop(),
  Mobile: () => m.platform_mobile(),
};
