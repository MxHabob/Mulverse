import { limitedStock } from "../../shared/builders.js";
import type { Subscription } from "../../shared/types.js";

/**
 * Public ElevenLabs Redeem Credit reference listings.
 * Retail USD pricing remains pending until commercially approved.
 */
export const subscriptions: readonly Subscription[] = [
  {
    id: "redeem-131k",
    name: {
      ar: "رصيد ElevenLabs 131K (كود استرداد)",
      en: "ElevenLabs Redeem 131K Credit",
    },
    description: {
      ar: "كود استرداد رصيد 131K لتوليد الصوت والدبلجة عبر ElevenLabs (السعر التجاري قيد الاعتماد).",
      en: "Redeemable 131K credit code for ElevenLabs voice generation (retail price pending).",
    },
    stock: limitedStock(3149, 25),
    quantity: { min: 1 },
    features: [
      {
        ar: "كود استرداد مباشر بقيمة 131K رصيد صوتي",
        en: "Direct redeem code for 131K voice credits",
      },
    ],
    fulfillment: {
      activation: {
        ar: "تفعيل عبر استرداد الكود على حسابك.",
        en: "Activated via direct credit redemption on your account.",
      },
      delivery: {
        ar: "تسليم الكود عبر مكتب طلبات مولفيرس بعد اعتماد الطلب.",
        en: "Delivered via Mulverse Order Desk once confirmed.",
      },
    },
    status: "coming-soon",
    dataOrigin: "reference",
    featured: false,
    order: 1,
  },
  {
    id: "redeem-300k",
    name: {
      ar: "رصيد ElevenLabs 300K (كود استرداد)",
      en: "ElevenLabs Redeem 300K Credit",
    },
    description: {
      ar: "كود استرداد رصيد 300K لتوليد الصوت والدبلجة عبر ElevenLabs (السعر التجاري قيد الاعتماد).",
      en: "Redeemable 300K credit code for ElevenLabs voice generation (retail price pending).",
    },
    stock: limitedStock(869, 25),
    quantity: { min: 1 },
    features: [
      {
        ar: "كود استرداد مباشر بقيمة 300K رصيد صوتي",
        en: "Direct redeem code for 300K voice credits",
      },
    ],
    fulfillment: {
      activation: {
        ar: "تفعيل عبر استرداد الكود على حسابك.",
        en: "Activated via direct credit redemption on your account.",
      },
      delivery: {
        ar: "تسليم الكود عبر مكتب طلبات مولفيرس بعد اعتماد الطلب.",
        en: "Delivered via Mulverse Order Desk once confirmed.",
      },
    },
    status: "coming-soon",
    dataOrigin: "reference",
    featured: true,
    order: 2,
  },
  {
    id: "redeem-1m",
    name: {
      ar: "رصيد ElevenLabs 1M (كود استرداد)",
      en: "ElevenLabs Redeem 1M Credit",
    },
    description: {
      ar: "كود استرداد رصيد مليون (1M) للاستخدام المكثف في ElevenLabs (السعر التجاري قيد الاعتماد).",
      en: "Redeemable 1M credit code for high-volume ElevenLabs production (retail price pending).",
    },
    stock: limitedStock(750, 25),
    quantity: { min: 1 },
    features: [
      {
        ar: "كود استرداد مباشر بقيمة 1M رصيد صوتي",
        en: "Direct redeem code for 1M voice credits",
      },
    ],
    fulfillment: {
      activation: {
        ar: "تفعيل عبر استرداد الكود على حسابك.",
        en: "Activated via direct credit redemption on your account.",
      },
      delivery: {
        ar: "تسليم الكود عبر مكتب طلبات مولفيرس بعد اعتماد الطلب.",
        en: "Delivered via Mulverse Order Desk once confirmed.",
      },
    },
    status: "coming-soon",
    dataOrigin: "reference",
    featured: false,
    order: 3,
  },
];
