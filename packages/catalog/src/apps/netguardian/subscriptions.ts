import { duration, price } from "../../shared/builders.js";
import type { Subscription } from "../../shared/types.js";

export const subscriptions: readonly Subscription[] = [
  {
    id: "monthly",
    groupId: "vpn",
    name: { ar: "Proton VPN — شهري", en: "Proton VPN — Monthly" },
    description: {
      ar: "باقة تجريبية للاختبار فقط.",
      en: "A fictional demo plan for testing only.",
    },
    duration: duration(1, "month"),
    price: price(29, "SAR"),
    compareAtPrice: price(35, "SAR"),
    terms: {
      format: "markdown",
      content: {
        ar: "بيانات تجريبية للعرض والتطوير فقط؛ لا تمثل سعرًا أو اشتراكًا حقيقيًا.",
        en: "Demo data for display and development only; this is not a real price or subscription.",
      },
    },
    features: [
      { ar: "وصول لعدة أجهزة", en: "Multi-device access" },
      { ar: "لوحة للخصوصية", en: "Privacy dashboard" },
    ],
    status: "active",
    dataOrigin: "sample",
    featured: false,
    order: 1,
  },
  {
    id: "quarterly",
    groupId: "vpn",
    name: { ar: "Proton VPN — كل 3 أشهر", en: "Proton VPN — Quarterly" },
    description: {
      ar: "باقة تجريبية للاختبار فقط.",
      en: "A fictional demo plan for testing only.",
    },
    duration: duration(3, "month"),
    price: price(78, "SAR"),
    compareAtPrice: price(87, "SAR"),
    terms: {
      format: "markdown",
      content: {
        ar: "بيانات تجريبية للعرض والتطوير فقط؛ لا تمثل سعرًا أو اشتراكًا حقيقيًا.",
        en: "Demo data for display and development only; this is not a real price or subscription.",
      },
    },
    features: [
      { ar: "وصول لعدة أجهزة", en: "Multi-device access" },
      { ar: "لوحة للخصوصية", en: "Privacy dashboard" },
    ],
    status: "active",
    dataOrigin: "sample",
    featured: true,
    order: 2,
  },
  {
    id: "annual",
    groupId: "vpn",
    name: { ar: "Proton VPN — سنوي", en: "Proton VPN — Annual" },
    description: {
      ar: "باقة تجريبية للاختبار فقط.",
      en: "A fictional demo plan for testing only.",
    },
    duration: duration(1, "year"),
    price: price(276, "SAR"),
    compareAtPrice: price(348, "SAR"),
    terms: {
      format: "markdown",
      content: {
        ar: "بيانات تجريبية للعرض والتطوير فقط؛ لا تمثل سعرًا أو اشتراكًا حقيقيًا.",
        en: "Demo data for display and development only; this is not a real price or subscription.",
      },
    },
    features: [
      { ar: "وصول لعدة أجهزة", en: "Multi-device access" },
      { ar: "لوحة للخصوصية", en: "Privacy dashboard" },
    ],
    status: "active",
    dataOrigin: "sample",
    featured: false,
    order: 3,
  },
  {
    id: "mail-monthly",
    groupId: "mail",
    name: { ar: "Proton Mail — شهري", en: "Proton Mail — Monthly" },
    description: {
      ar: "باقة تجريبية مدمجة ضمن بطاقة Proton.",
      en: "Sample demo plan consolidated under Proton.",
    },
    duration: duration(1, "month"),
    price: price(15, "SAR"),
    compareAtPrice: price(18, "SAR"),
    terms: {
      format: "markdown",
      content: {
        ar: "بيانات تجريبية للعرض والتطوير فقط؛ لا تمثل سعرًا أو اشتراكًا حقيقيًا.",
        en: "Demo data for display and development only; this is not a real price or subscription.",
      },
    },
    features: [
      { ar: "بريد مشفر بالكامل", en: "End-to-end encrypted email" },
      { ar: "حماية الخصوصية", en: "Privacy protection" },
    ],
    status: "active",
    dataOrigin: "sample",
    featured: false,
    order: 4,
  },
];
