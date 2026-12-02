import type {
  BulkDiscount,
  Duration,
  DurationUnit,
  Price,
  Stock,
  Text,
  Warranty,
} from "./types.js";

export function price(amount: number, currency = "USD"): Price {
  return { amount, currency };
}

export function duration(value: number, unit: DurationUnit): Duration {
  return { value, unit };
}

export function fullWarranty(notes?: Text): Warranty {
  return { kind: "full", ...(notes ? { notes } : {}) };
}

export function limitedWarranty(
  value: number,
  unit: DurationUnit,
  notes?: Text,
): Warranty {
  return {
    kind: "limited",
    duration: { value, unit },
    ...(notes ? { notes } : {}),
  };
}

export function noWarranty(notes?: Text): Warranty {
  return { kind: "none", ...(notes ? { notes } : {}) };
}

export function limitedStock(
  quantity: number,
  lowStockThreshold?: number,
): Stock {
  return {
    kind: "limited",
    quantity,
    ...(lowStockThreshold !== undefined ? { lowStockThreshold } : {}),
  };
}

export function unlimitedStock(): Stock {
  return { kind: "unlimited" };
}

export function availableStock(): Stock {
  return { kind: "available" };
}

export function outOfStock(): Stock {
  return { kind: "out-of-stock" };
}

export function percentDiscount(
  minQuantity: number,
  percent: number,
): BulkDiscount {
  return { minQuantity, type: "percent", value: percent };
}

export function bonusUnitsDiscount(
  minQuantity: number,
  bonusUnits: number,
): BulkDiscount {
  return { minQuantity, type: "bonus-units", value: bonusUnits };
}
