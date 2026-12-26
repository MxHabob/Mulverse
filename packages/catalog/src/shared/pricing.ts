import type {
  App,
  BulkDiscount,
  OfferCalculation,
  StockState,
  Subscription,
} from "./types.js";

function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function getStockState(subscription: Subscription): StockState {
  const max = getMaxOrderQuantity(subscription);
  if (
    max !== undefined &&
    (!Number.isSafeInteger(max) || max < getMinOrderQuantity(subscription))
  ) {
    return "out-of-stock";
  }
  const stock = subscription.stock;
  if (!stock) return "unknown";
  if (stock.kind === "unlimited") return "unlimited";
  if (stock.kind === "available") return "available";
  if (stock.kind === "out-of-stock") return "out-of-stock";
  const threshold = stock.lowStockThreshold ?? 5;
  return stock.quantity <= threshold ? "low-stock" : "in-stock";
}

export function isOfferInStock(subscription: Subscription): boolean {
  return getStockState(subscription) !== "out-of-stock";
}

export function isOfferOrderable(
  app: App,
  subscription: Subscription,
): boolean {
  return (
    app.status === "active" &&
    subscription.status === "active" &&
    subscription.price !== undefined &&
    Number.isFinite(subscription.price.amount) &&
    subscription.price.amount > 0 &&
    isOfferInStock(subscription)
  );
}

export function getMinOrderQuantity(subscription: Subscription): number {
  return Math.max(1, subscription.quantity?.min ?? 1);
}

export function getMaxOrderQuantity(
  subscription: Subscription,
): number | undefined {
  const configuredMax = subscription.quantity?.max;
  const stockMax =
    subscription.stock?.kind === "limited"
      ? Math.max(0, subscription.stock.quantity)
      : undefined;

  if (configuredMax !== undefined && stockMax !== undefined) {
    return Math.min(configuredMax, stockMax);
  }
  return configuredMax ?? stockMax;
}

export function clampOrderQuantity(
  subscription: Subscription,
  requested: number,
): number {
  const min = getMinOrderQuantity(subscription);
  const max = getMaxOrderQuantity(subscription);
  const step = subscription.quantity?.step;
  if (!isOfferInStock(subscription)) return 0;
  const safe = Number.isFinite(requested) ? Math.floor(requested) : min;
  const bounded = Math.min(max ?? Number.MAX_SAFE_INTEGER, Math.max(min, safe));
  if (step && Number.isInteger(step) && step > 1) {
    return min + Math.floor((bounded - min) / step) * step;
  }
  return bounded;
}

export function getApplicableBulkDiscount(
  bulkDiscounts: readonly BulkDiscount[] | undefined,
  quantity: number,
): BulkDiscount | undefined {
  if (!bulkDiscounts || bulkDiscounts.length === 0 || quantity < 1) {
    return undefined;
  }
  let best: BulkDiscount | undefined;
  for (const tier of bulkDiscounts) {
    if (quantity >= tier.minQuantity) {
      if (!best || tier.minQuantity > best.minQuantity) {
        best = tier;
      }
    }
  }
  return best;
}

export function getCompareAtSavingsPercent(subscription: Subscription): number {
  const price = subscription.price;
  const compareAt = subscription.compareAtPrice;
  if (
    !price ||
    !compareAt ||
    price.currency !== compareAt.currency ||
    compareAt.amount <= price.amount ||
    compareAt.amount <= 0
  ) {
    return 0;
  }
  return Math.round(
    ((compareAt.amount - price.amount) / compareAt.amount) * 100,
  );
}

export function calculateOfferTotal(
  subscription: Subscription,
  requestedQuantity = 1,
): OfferCalculation | undefined {
  const price = subscription.price;
  if (!price) return undefined;

  const quantity = clampOrderQuantity(subscription, requestedQuantity);
  if (quantity < 1) return undefined;
  const unitPrice = price.amount;
  const subtotal = roundMoney(unitPrice * quantity);
  const appliedBulkDiscount = getApplicableBulkDiscount(
    subscription.bulkDiscounts,
    quantity,
  );

  let discountAmount = 0;
  let bonusUnits = 0;

  if (appliedBulkDiscount) {
    if (appliedBulkDiscount.type === "percent") {
      discountAmount = roundMoney(subtotal * (appliedBulkDiscount.value / 100));
    } else if (appliedBulkDiscount.type === "bonus-units") {
      bonusUnits = appliedBulkDiscount.value;
    }
  }

  const total = roundMoney(Math.max(0, subtotal - discountAmount));
  const effectiveUnitPrice = roundMoney(total / quantity);

  return {
    quantity,
    currency: price.currency,
    unitPrice,
    effectiveUnitPrice,
    subtotal,
    discountAmount,
    total,
    bonusUnits,
    appliedBulkDiscount,
    compareAtSavingsPercent: getCompareAtSavingsPercent(subscription),
  };
}
