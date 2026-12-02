import { duration, price } from "../../shared/builders.js";
import type { Subscription } from "../../shared/types.js";

export const subscriptions: readonly Subscription[] = [
  {
    id: "monthly",
    groupId: "premium",
    name: { ar: "YouTube Premium — شهري", en: "YouTube Premium — Monthly" },
    description: {
      ar: "باقة تجريبية للاختبار فقط.",
      en: "A fictional demo plan for testing only.",
    },
    duration: duration(1, "month"),
    price: price(15, "SAR"),
    compareAtPrice: price(18, "SAR"),
    details: {
      format: "markdown",
      content: {
        ar: "### YouTube Premium — شهري\nمدة الباقة: شهر واحد.\n\n- مشاهدة بلا إعلانات\n- مكتبة للمشاهدة دون اتصال\n\n**سعر تجريبي غير حقيقي.**",
        en: "### YouTube Premium — Monthly\nDuration: 1 month.\n\n- Ad-free viewing\n- Offline library\n\n**Fictional demo price.**",
      },
    },
    terms: {
      format: "markdown",
      content: {
        ar: "بيانات تجريبية للعرض والتطوير فقط؛ لا تمثل سعرًا أو اشتراكًا حقيقيًا.",
        en: "Demo data for display and development only; this is not a real price or subscription.",
      },
    },
    features: [
      { ar: "مشاهدة بلا إعلانات", en: "Ad-free viewing" },
      { ar: "مكتبة للمشاهدة دون اتصال", en: "Offline library" },
    ],
    status: "active",
    dataOrigin: "sample",
    featured: false,
    order: 1,
  },
  {
    id: "quarterly",
    groupId: "premium",
    name: {
      ar: "YouTube Premium — كل 3 أشهر",
      en: "YouTube Premium — Quarterly",
    },
    description: {
      ar: "باقة تجريبية للاختبار فقط.",
      en: "A fictional demo plan for testing only.",
    },
    duration: duration(3, "month"),
    price: price(41, "SAR"),
    compareAtPrice: price(45, "SAR"),
    details: {
      format: "markdown",
      content: {
        ar: "### YouTube Premium — كل 3 أشهر\nمدة الباقة: 3 أشهر.\n\n- مشاهدة بلا إعلانات\n- مكتبة للمشاهدة دون اتصال\n\n**سعر تجريبي غير حقيقي.**",
        en: "### YouTube Premium — Quarterly\nDuration: 3 months.\n\n- Ad-free viewing\n- Offline library\n\n**Fictional demo price.**",
      },
    },
    terms: {
      format: "markdown",
      content: {
        ar: "بيانات تجريبية للعرض والتطوير فقط؛ لا تمثل سعرًا أو اشتراكًا حقيقيًا.",
        en: "Demo data for display and development only; this is not a real price or subscription.",
      },
    },
    features: [
      { ar: "مشاهدة بلا إعلانات", en: "Ad-free viewing" },
      { ar: "مكتبة للمشاهدة دون اتصال", en: "Offline library" },
    ],
    status: "active",
    dataOrigin: "sample",
    featured: true,
    order: 2,
  },
  {
    id: "annual",
    groupId: "premium",
    name: { ar: "YouTube Premium — سنوي", en: "YouTube Premium — Annual" },
    description: {
      ar: "باقة تجريبية للاختبار فقط.",
      en: "A fictional demo plan for testing only.",
    },
    duration: duration(1, "year"),
    price: price(143, "SAR"),
    compareAtPrice: price(180, "SAR"),
    details: {
      format: "markdown",
      content: {
        ar: "### YouTube Premium — سنوي\nمدة الباقة: سنة واحدة.\n\n- مشاهدة بلا إعلانات\n- مكتبة للمشاهدة دون اتصال\n\n**سعر تجريبي غير حقيقي.**",
        en: "### YouTube Premium — Annual\nDuration: 1 year.\n\n- Ad-free viewing\n- Offline library\n\n**Fictional demo price.**",
      },
    },
    terms: {
      format: "markdown",
      content: {
        ar: "بيانات تجريبية للعرض والتطوير فقط؛ لا تمثل سعرًا أو اشتراكًا حقيقيًا.",
        en: "Demo data for display and development only; this is not a real price or subscription.",
      },
    },
    features: [
      { ar: "مشاهدة بلا إعلانات", en: "Ad-free viewing" },
      { ar: "مكتبة للمشاهدة دون اتصال", en: "Offline library" },
    ],
    status: "active",
    dataOrigin: "sample",
    featured: false,
    order: 3,
  },
  {
    id: "music-monthly",
    groupId: "music",
    name: { ar: "YouTube Music — شهري", en: "YouTube Music — Monthly" },
    description: {
      ar: "باقة تجريبية مدمجة ضمن بطاقة YouTube.",
      en: "Sample demo plan consolidated under YouTube.",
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
      { ar: "استماع بلا إعلانات", en: "Ad-free listening" },
      { ar: "تشغيل دون اتصال", en: "Offline playback" },
    ],
    status: "active",
    dataOrigin: "sample",
    featured: false,
    order: 4,
  },
  {
    id: "kids-coming-soon",
    groupId: "kids",
    name: { ar: "YouTube Kids — قريبًا", en: "YouTube Kids — Coming Soon" },
    description: {
      ar: "خيار عائلي مدمج ضمن YouTube بانتظار اعتماد العروض النهائية.",
      en: "Family-safe tier grouped under YouTube awaiting confirmed offers.",
    },
    duration: duration(1, "month"),
    status: "coming-soon",
    dataOrigin: "sample",
    featured: false,
    order: 5,
  },
];
