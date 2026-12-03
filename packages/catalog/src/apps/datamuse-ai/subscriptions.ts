import {
  availableStock,
  duration,
  fullWarranty,
  limitedStock,
  price,
} from "../../shared/builders.js";
import type { Subscription } from "../../shared/types.js";

function createApiCreditTier(config: {
  credit: number;
  supplierCostUsd: number;
  stockCount?: number;
  featured?: boolean;
  order: number;
}): Subscription {
  const formattedCredit = `$${config.credit.toLocaleString("en-US")}`;
  return {
    id: `credit-${config.credit}`,
    groupId: "credit",
    name: {
      ar: `رصيد ${formattedCredit} — API GPT`,
      en: `${formattedCredit} Credit — API GPT`,
    },
    description: {
      ar: `مفتاح API برصيد ${formattedCredit} صالح لمدة شهر واحد مع ضمان كامل (السعر التجاري قيد الاعتماد).`,
      en: `API key loaded with ${formattedCredit} credit, valid for 1 month with full warranty (retail price pending).`,
    },
    creditValue: price(config.credit, "USD"),
    duration: duration(1, "month"),
    warranty: fullWarranty({
      ar: "ضمان كامل طوال مدة الشهر.",
      en: "Full warranty for the entire 1-month validity.",
    }),
    stock:
      config.stockCount !== undefined
        ? limitedStock(config.stockCount, 10)
        : availableStock(),
    quantity: { min: 1 },
    features: [
      { ar: `قيمة الرصيد البرمجي: ${formattedCredit}`, en: `API credit balance: ${formattedCredit}` },
      { ar: "صالح لمدة شهر واحد بضمان كامل", en: "1-month validity with full warranty" },
    ],
    fulfillment: {
      delivery: { ar: "تسليم مفتاح API عبر مكتب طلبات مولفيرس بعد تأكيد الطلب.", en: "API key delivered via Mulverse Order Desk upon confirmation." },
      compensation: { ar: "ضمان كامل طوال صلاحية المفتاح لمدة شهر واحد.", en: "Full replacement warranty during the 1-month validity period." },
    },
    supplier: {
      provider: "hitmeow",
      rawTitle: `API GPT ${formattedCredit} Credit`,
      cost: price(config.supplierCostUsd, "USD"),
      stockCount: config.stockCount,
      warrantySummary: "Full 1-month warranty",
    },
    status: "coming-soon",
    dataOrigin: "reference",
    featured: config.featured ?? false,
    order: config.order,
  };
}

export const subscriptions: readonly Subscription[] = [
  createApiCreditTier({ credit: 10, supplierCostUsd: 1.11, stockCount: 96, order: 1 }),
  createApiCreditTier({ credit: 30, supplierCostUsd: 1.49, stockCount: 96, order: 2 }),
  createApiCreditTier({ credit: 50, supplierCostUsd: 2.63, stockCount: 100, order: 3 }),
  createApiCreditTier({ credit: 100, supplierCostUsd: 4.53, stockCount: 99, featured: true, order: 4 }),
  createApiCreditTier({ credit: 200, supplierCostUsd: 8.72, stockCount: 100, order: 5 }),
  createApiCreditTier({ credit: 300, supplierCostUsd: 15.05, stockCount: 99, order: 6 }),
  createApiCreditTier({ credit: 500, supplierCostUsd: 22.81, order: 7 }),
  createApiCreditTier({ credit: 1000, supplierCostUsd: 34.23, order: 8 }),
];
