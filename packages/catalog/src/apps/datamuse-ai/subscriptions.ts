import {
  availableStock,
  duration,
  fullWarranty,
  limitedStock,
  price,
} from "../../shared/builders.js";
import type { Subscription } from "../../shared/types.js";

function createCodexCreditTier(config: {
  credit: number;
  amount: number;
  stockCount?: number;
  featured?: boolean;
  order: number;
}): Subscription {
  const formattedCredit = `$${config.credit.toLocaleString("en-US")}`;
  return {
    id: `credit-${config.credit}`,
    groupId: "credit",
    name: {
      ar: `رصيد ${formattedCredit} — Codex Astra API`,
      en: `${formattedCredit} Credit — Codex Astra API`,
    },
    description: {
      ar: `مفتاح API برصيد ${formattedCredit} صالح لمدة شهر واحد مع ضمان كامل.`,
      en: `API key loaded with ${formattedCredit} credit, valid for 1 month with full warranty.`,
    },
    creditValue: price(config.credit, "USD"),
    duration: duration(1, "month"),
    price: price(config.amount, "USD"),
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
      {
        ar: "صالح لمدة شهر واحد بضمان كامل",
        en: "1-month validity with full warranty",
      },
    ],
    status: "active",
    dataOrigin: "reference",
    featured: config.featured ?? false,
    order: config.order,
  };
}

export const subscriptions: readonly Subscription[] = [
  createCodexCreditTier({ credit: 10, amount: 1.11, stockCount: 96, order: 1 }),
  createCodexCreditTier({ credit: 30, amount: 1.49, stockCount: 96, order: 2 }),
  createCodexCreditTier({
    credit: 50,
    amount: 2.63,
    stockCount: 100,
    order: 3,
  }),
  createCodexCreditTier({
    credit: 100,
    amount: 4.53,
    stockCount: 99,
    featured: true,
    order: 4,
  }),
  createCodexCreditTier({
    credit: 200,
    amount: 8.72,
    stockCount: 100,
    order: 5,
  }),
  createCodexCreditTier({
    credit: 300,
    amount: 15.05,
    stockCount: 99,
    order: 6,
  }),
  createCodexCreditTier({ credit: 500, amount: 22.81, order: 7 }),
  createCodexCreditTier({ credit: 1000, amount: 34.23, order: 8 }),
];
