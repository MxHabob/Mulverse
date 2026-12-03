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
      ar: `مفتاح API برصيد ${formattedCredit} لمدة شهر واحد (السعر والشروط قيد الاعتماد التجاري).`,
      en: `API key loaded with ${formattedCredit} credit for 1 month (retail pricing and terms pending confirmation).`,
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
      {
        ar: `قيمة الرصيد البرمجي: ${formattedCredit}`,
        en: `API credit balance: ${formattedCredit}`,
      },
    ],
    fulfillment: {
      delivery: {
        ar: "تسليم مفتاح API عبر مكتب طلبات مولفيرس بعد تأكيد الطلب.",
        en: "API key delivered via Mulverse Order Desk upon confirmation.",
      },
    },
    status: "coming-soon",
    dataOrigin: "reference",
    featured: config.featured ?? false,
    order: config.order,
  };
}

export const subscriptions: readonly Subscription[] = [
  createApiCreditTier({ credit: 10, stockCount: 96, order: 1 }),
  createApiCreditTier({ credit: 30, stockCount: 96, order: 2 }),
  createApiCreditTier({ credit: 50, stockCount: 100, order: 3 }),
  createApiCreditTier({ credit: 100, stockCount: 99, featured: true, order: 4 }),
  createApiCreditTier({ credit: 200, stockCount: 100, order: 5 }),
  createApiCreditTier({ credit: 300, stockCount: 99, order: 6 }),
  createApiCreditTier({ credit: 500, order: 7 }),
  createApiCreditTier({ credit: 1000, order: 8 }),
];
