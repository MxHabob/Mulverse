import { duration, price } from "../../shared/builders.js";
import type { Subscription } from "../../shared/types.js";

export const subscriptions: readonly Subscription[] = [
  {
    id: "monthly",
    groupId: "creative-cloud",
    name: { ar: "Creative Cloud — شهري", en: "Creative Cloud — Monthly" },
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
      { ar: "قوالب مميزة", en: "Premium templates" },
      { ar: "تصدير عالي الدقة", en: "High-resolution exports" },
    ],
    status: "active",
    dataOrigin: "sample",
    featured: false,
    order: 1,
  },
  {
    id: "quarterly",
    groupId: "creative-cloud",
    name: {
      ar: "Creative Cloud — كل 3 أشهر",
      en: "Creative Cloud — Quarterly",
    },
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
      { ar: "قوالب مميزة", en: "Premium templates" },
      { ar: "تصدير عالي الدقة", en: "High-resolution exports" },
    ],
    status: "active",
    dataOrigin: "sample",
    featured: true,
    order: 2,
  },
  {
    id: "annual",
    groupId: "creative-cloud",
    name: { ar: "Creative Cloud — سنوي", en: "Creative Cloud — Annual" },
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
      { ar: "قوالب مميزة", en: "Premium templates" },
      { ar: "تصدير عالي الدقة", en: "High-resolution exports" },
    ],
    status: "active",
    dataOrigin: "sample",
    featured: false,
    order: 3,
  },
  {
    id: "photoshop-monthly",
    groupId: "photoshop",
    name: { ar: "Adobe Photoshop — شهري", en: "Adobe Photoshop — Monthly" },
    description: {
      ar: "باقة تجريبية مدمجة ضمن بطاقة Adobe.",
      en: "Sample demo plan consolidated under Adobe.",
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
      { ar: "تحرير صور احترافي", en: "Professional photo editing" },
      { ar: "تصدير عالي الدقة", en: "High-resolution exports" },
    ],
    status: "active",
    dataOrigin: "sample",
    featured: false,
    order: 4,
  },
  {
    id: "illustrator-monthly",
    groupId: "illustrator",
    name: { ar: "Adobe Illustrator — شهري", en: "Adobe Illustrator — Monthly" },
    description: {
      ar: "باقة تجريبية مدمجة ضمن بطاقة Adobe.",
      en: "Sample demo plan consolidated under Adobe.",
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
      { ar: "تصميم متجهي وشعارات", en: "Vector artwork & logos" },
      { ar: "تصدير عالي الدقة", en: "High-resolution exports" },
    ],
    status: "active",
    dataOrigin: "sample",
    featured: false,
    order: 5,
  },
];
