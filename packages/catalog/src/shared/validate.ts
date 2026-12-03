import type {
  Assets,
  BulkDiscount,
  Catalog,
  Duration,
  Issue,
  Price,
  QuantityConstraints,
  Stock,
  Warranty,
} from "./types.js";
import { isHexColor, isSvgMarkup } from "./assets/svg.js";
import { isValidCurrencyCode } from "./currency.js";

export function validateCatalog(catalog: Catalog): Issue[] {
  const issues: Issue[] = [];
  const categoryIds = new Set<string>();
  const appIds = new Set<string>();
  const appSlugs = new Set<string>();
  const appAliases = new Set<string>();

  for (const [index, category] of catalog.categories.entries()) {
    if (categoryIds.has(category.id)) {
      issues.push({
        code: "duplicate-category-id",
        path: `categories.${index}.id`,
        message: `Category id "${category.id}" is used more than once.`,
      });
    }
    categoryIds.add(category.id);
  }

  for (const [appIndex, app] of catalog.apps.entries()) {
    const appPath = `apps.${appIndex}`;
    if (appIds.has(app.id)) {
      issues.push({
        code: "duplicate-app-id",
        path: `${appPath}.id`,
        message: `App id "${app.id}" is used more than once.`,
      });
    }
    appIds.add(app.id);

    if (appSlugs.has(app.slug)) {
      issues.push({
        code: "duplicate-app-slug",
        path: `${appPath}.slug`,
        message: `App slug "${app.slug}" is used more than once.`,
      });
    }
    appSlugs.add(app.slug);

    for (const [aliasIndex, alias] of (app.aliases ?? []).entries()) {
      if (!alias.trim()) {
        issues.push({
          code: "empty-app-alias",
          path: `${appPath}.aliases.${aliasIndex}`,
          message: "App alias must not be empty.",
        });
      } else if (appAliases.has(alias) || alias === app.slug) {
        issues.push({
          code: "duplicate-app-alias",
          path: `${appPath}.aliases.${aliasIndex}`,
          message: `App alias "${alias}" is duplicated or matches its own slug.`,
        });
      } else {
        appAliases.add(alias);
      }
    }

    if (!categoryIds.has(app.categoryId)) {
      issues.push({
        code: "unknown-category",
        path: `${appPath}.categoryId`,
        message: `App references unknown category "${app.categoryId}".`,
      });
    }

    for (const [colorName, color] of [
      ["background", app.brand.background],
      ["foreground", app.brand.foreground],
    ] as const) {
      if (!isHexColor(color)) {
        issues.push({
          code: "invalid-brand-color",
          path: `${appPath}.brand.${colorName}`,
          message: "Brand colors must use six-digit hex notation.",
        });
      }
    }
    if (!app.brand.monogram.trim()) {
      issues.push({
        code: "empty-brand-monogram",
        path: `${appPath}.brand.monogram`,
        message: "Brand monogram must not be empty.",
      });
    }

    validateAssets(app.assets, `${appPath}.assets`, issues);

    const offerGroupIds = new Set<string>();
    for (const [groupIndex, group] of (app.offerGroups ?? []).entries()) {
      if (offerGroupIds.has(group.id)) {
        issues.push({
          code: "duplicate-offer-group-id",
          path: `${appPath}.offerGroups.${groupIndex}.id`,
          message: `Offer group id "${group.id}" is duplicated in this app.`,
        });
      }
      offerGroupIds.add(group.id);
    }

    const subscriptionIds = new Set<string>();
    for (const [index, subscription] of app.subscriptions.entries()) {
      const path = `${appPath}.subscriptions.${index}`;
      if (subscriptionIds.has(subscription.id)) {
        issues.push({
          code: "duplicate-subscription-id",
          path: `${path}.id`,
          message: `Subscription id "${subscription.id}" is duplicated in this app.`,
        });
      }
      subscriptionIds.add(subscription.id);
      validateAssets(subscription.assets, `${path}.assets`, issues);

      if (
        subscription.groupId &&
        offerGroupIds.size > 0 &&
        !offerGroupIds.has(subscription.groupId)
      ) {
        issues.push({
          code: "unknown-offer-group",
          path: `${path}.groupId`,
          message: `Subscription references unknown offer group "${subscription.groupId}".`,
        });
      }

      for (const [key, price] of [
        ["price", subscription.price],
        ["compareAtPrice", subscription.compareAtPrice],
        ["creditValue", subscription.creditValue],
      ] as const) {
        if (price) validatePrice(price, `${path}.${key}`, issues);
      }

      if (subscription.duration) {
        validateDuration(subscription.duration, `${path}.duration`, issues);
      }

      if (subscription.warranty) {
        validateWarranty(subscription.warranty, `${path}.warranty`, issues);
      }

      if (subscription.stock) {
        validateStock(subscription.stock, `${path}.stock`, issues);
      }

      if (subscription.quantity) {
        validateQuantity(subscription.quantity, `${path}.quantity`, issues);
      }

      if (subscription.bulkDiscounts) {
        validateBulkDiscounts(
          subscription.bulkDiscounts,
          `${path}.bulkDiscounts`,
          issues,
        );
      }

      if (subscription.supplier?.cost) {
        validatePrice(
          subscription.supplier.cost,
          `${path}.supplier.cost`,
          issues,
        );
      }

      if (subscription.supplier?.bulkDiscounts) {
        validateBulkDiscounts(
          subscription.supplier.bulkDiscounts,
          `${path}.supplier.bulkDiscounts`,
          issues,
        );
      }

      if (subscription.status === "active" && !subscription.price) {
        issues.push({
          code: "active-subscription-missing-price",
          path: `${path}.price`,
          message: "An active subscription must define its price.",
        });
      }
      if (subscription.status === "active" && app.status !== "active") {
        issues.push({
          code: "active-subscription-for-inactive-app",
          path: `${path}.status`,
          message: "An active subscription requires an active app.",
        });
      }
    }
  }

  for (const alias of appAliases) {
    if (appSlugs.has(alias)) {
      issues.push({
        code: "alias-collides-with-slug",
        path: "apps",
        message: `Alias "${alias}" collides with an existing app slug.`,
      });
    }
  }

  return issues;
}

function validateDuration(
  duration: Duration,
  path: string,
  issues: Issue[],
): void {
  if (!Number.isInteger(duration.value) || duration.value <= 0) {
    issues.push({
      code: "invalid-duration",
      path: `${path}.value`,
      message: "Duration must be a positive integer.",
    });
  }
}

function validateWarranty(
  warranty: Warranty,
  path: string,
  issues: Issue[],
): void {
  if (warranty.kind === "limited" && !warranty.duration) {
    issues.push({
      code: "limited-warranty-missing-duration",
      path: `${path}.duration`,
      message: "A limited warranty must define a duration.",
    });
  }
  if (warranty.duration) {
    validateDuration(warranty.duration, `${path}.duration`, issues);
  }
}

function validateStock(stock: Stock, path: string, issues: Issue[]): void {
  if (stock.kind === "limited") {
    if (!Number.isInteger(stock.quantity) || stock.quantity < 0) {
      issues.push({
        code: "invalid-stock-quantity",
        path: `${path}.quantity`,
        message: "Limited stock quantity must be a non-negative integer.",
      });
    }
    if (
      stock.lowStockThreshold !== undefined &&
      (!Number.isInteger(stock.lowStockThreshold) ||
        stock.lowStockThreshold < 0)
    ) {
      issues.push({
        code: "invalid-stock-threshold",
        path: `${path}.lowStockThreshold`,
        message: "Low stock threshold must be a non-negative integer.",
      });
    }
  }
}

function validateQuantity(
  quantity: QuantityConstraints,
  path: string,
  issues: Issue[],
): void {
  if (
    quantity.min !== undefined &&
    (!Number.isInteger(quantity.min) || quantity.min < 1)
  ) {
    issues.push({
      code: "invalid-quantity-min",
      path: `${path}.min`,
      message: "Minimum quantity must be an integer >= 1.",
    });
  }
  if (
    quantity.max !== undefined &&
    (!Number.isInteger(quantity.max) ||
      quantity.max < Math.max(1, quantity.min ?? 1))
  ) {
    issues.push({
      code: "invalid-quantity-max",
      path: `${path}.max`,
      message: "Maximum quantity must be an integer >= minimum quantity.",
    });
  }
  if (
    quantity.step !== undefined &&
    (!Number.isInteger(quantity.step) || quantity.step < 1)
  ) {
    issues.push({
      code: "invalid-quantity-step",
      path: `${path}.step`,
      message: "Quantity step must be a positive integer.",
    });
  }
}

function validateBulkDiscounts(
  tiers: readonly BulkDiscount[],
  path: string,
  issues: Issue[],
): void {
  const seenMins = new Set<number>();
  for (const [index, tier] of tiers.entries()) {
    const tierPath = `${path}.${index}`;
    if (!Number.isInteger(tier.minQuantity) || tier.minQuantity < 2) {
      issues.push({
        code: "invalid-bulk-discount-min",
        path: `${tierPath}.minQuantity`,
        message: "Bulk discount minQuantity must be an integer >= 2.",
      });
    }
    if (seenMins.has(tier.minQuantity)) {
      issues.push({
        code: "duplicate-bulk-discount-min",
        path: `${tierPath}.minQuantity`,
        message: `Duplicate bulk discount threshold "${tier.minQuantity}".`,
      });
    }
    seenMins.add(tier.minQuantity);

    if (!Number.isFinite(tier.value) || tier.value <= 0) {
      issues.push({
        code: "invalid-bulk-discount-value",
        path: `${tierPath}.value`,
        message: "Bulk discount value must be a positive number.",
      });
    } else if (tier.type === "percent" && tier.value >= 100) {
      issues.push({
        code: "invalid-bulk-discount-percent",
        path: `${tierPath}.value`,
        message: "Percentage bulk discount must be less than 100.",
      });
    } else if (
      tier.type === "bonus-units" &&
      !Number.isInteger(tier.value)
    ) {
      issues.push({
        code: "invalid-bulk-discount-bonus",
        path: `${tierPath}.value`,
        message: "Bonus-units bulk discount must be a positive integer.",
      });
    }
  }
}

function validatePrice(price: Price, path: string, issues: Issue[]): void {
  if (!Number.isFinite(price.amount) || price.amount < 0) {
    issues.push({
      code: "invalid-price",
      path: `${path}.amount`,
      message: "Price must be a non-negative finite number.",
    });
  }
  if (!isValidCurrencyCode(price.currency)) {
    issues.push({
      code: "invalid-currency",
      path: `${path}.currency`,
      message: "Currency must be a valid three-letter currency code.",
    });
  }
}

function validateAssets(
  assets: Assets | undefined,
  path: string,
  issues: Issue[],
): void {
  if (!assets) return;

  if (assets.logoSvg !== undefined && !isSvgMarkup(assets.logoSvg)) {
    issues.push({
      code: "invalid-logo-svg",
      path: `${path}.logoSvg`,
      message: "Logo asset must contain an SVG root element.",
    });
  }

  const imageIds = new Set<string>();
  for (const [index, image] of (assets.images ?? []).entries()) {
    const imagePath = `${path}.images.${index}`;
    if (imageIds.has(image.id)) {
      issues.push({
        code: "duplicate-image-id",
        path: `${imagePath}.id`,
        message: `Image id "${image.id}" is duplicated in this asset collection.`,
      });
    }
    imageIds.add(image.id);

    if (!image.src.trim()) {
      issues.push({
        code: "empty-image-src",
        path: `${imagePath}.src`,
        message: "Image source must not be empty.",
      });
    }
    for (const dimension of ["width", "height"] as const) {
      const value = image[dimension];
      if (value !== undefined && (!Number.isInteger(value) || value <= 0)) {
        issues.push({
          code: "invalid-image-dimension",
          path: `${imagePath}.${dimension}`,
          message: `Image ${dimension} must be a positive integer.`,
        });
      }
    }
  }
}
