import type { Subscription } from "../../shared/types.js";

export const subscriptions: readonly Subscription[] = [
  {
    id: "monthly",
    name: {
      ar: "شهري",
      en: "Monthly",
    },
    description: {
      ar: "باقة تجريبية للاختبار فقط.",
      en: "A fictional demo plan for testing only.",
    },
    duration: {
      value: 1,
      unit: "month",
    },
    price: {
      amount: 29,
      currency: "SAR",
    },
    compareAtPrice: {
      amount: 35,
      currency: "SAR",
    },
    details: {
      format: "markdown",
      content: {
        ar: "### شهري\nمدة الباقة: شهر واحد.\n\n- مشاهدة بلا إعلانات\n- مكتبة للمشاهدة دون اتصال\n\n**سعر تجريبي غير حقيقي.**",
        en: "### Monthly\nDuration: 1 month.\n\n- Ad-free viewing\n- Offline library\n\n**Fictional demo price.**",
      },
    },
    terms: {
      format: "markdown",
      content: {
        ar: "بيانات تجريبية للعرض والتطوير فقط؛ لا تمثل سعرًا أو اشتراكًا حقيقيًا.",
        en: "Demo data for display and development only; this is not a real price or subscription.",
      },
    },
    attributes: [
      {
        id: "billing-period",
        label: {
          ar: "مدة الفوترة",
          en: "Billing period",
        },
        value: {
          ar: "شهر واحد",
          en: "1 month",
        },
      },
      {
        id: "currency",
        label: {
          ar: "العملة",
          en: "Currency",
        },
        value: {
          ar: "ريال سعودي",
          en: "Saudi riyal",
        },
      },
      {
        id: "data-mode",
        label: {
          ar: "نوع البيانات",
          en: "Data mode",
        },
        value: {
          ar: "تجريبية",
          en: "Demo",
        },
      },
    ],
    features: [
      {
        ar: "مشاهدة بلا إعلانات",
        en: "Ad-free viewing",
      },
      {
        ar: "مكتبة للمشاهدة دون اتصال",
        en: "Offline library",
      },
    ],
    status: "active",
    featured: false,
    order: 1,
  },
  {
    id: "quarterly",
    name: {
      ar: "كل 3 أشهر",
      en: "Quarterly",
    },
    description: {
      ar: "باقة تجريبية للاختبار فقط.",
      en: "A fictional demo plan for testing only.",
    },
    duration: {
      value: 3,
      unit: "month",
    },
    price: {
      amount: 78,
      currency: "SAR",
    },
    compareAtPrice: {
      amount: 87,
      currency: "SAR",
    },
    details: {
      format: "markdown",
      content: {
        ar: "### كل 3 أشهر\nمدة الباقة: 3 أشهر.\n\n- مشاهدة بلا إعلانات\n- مكتبة للمشاهدة دون اتصال\n\n**سعر تجريبي غير حقيقي.**",
        en: "### Quarterly\nDuration: 3 months.\n\n- Ad-free viewing\n- Offline library\n\n**Fictional demo price.**",
      },
    },
    terms: {
      format: "markdown",
      content: {
        ar: "بيانات تجريبية للعرض والتطوير فقط؛ لا تمثل سعرًا أو اشتراكًا حقيقيًا.",
        en: "Demo data for display and development only; this is not a real price or subscription.",
      },
    },
    attributes: [
      {
        id: "billing-period",
        label: {
          ar: "مدة الفوترة",
          en: "Billing period",
        },
        value: {
          ar: "3 أشهر",
          en: "3 months",
        },
      },
      {
        id: "currency",
        label: {
          ar: "العملة",
          en: "Currency",
        },
        value: {
          ar: "ريال سعودي",
          en: "Saudi riyal",
        },
      },
      {
        id: "data-mode",
        label: {
          ar: "نوع البيانات",
          en: "Data mode",
        },
        value: {
          ar: "تجريبية",
          en: "Demo",
        },
      },
    ],
    features: [
      {
        ar: "مشاهدة بلا إعلانات",
        en: "Ad-free viewing",
      },
      {
        ar: "مكتبة للمشاهدة دون اتصال",
        en: "Offline library",
      },
    ],
    status: "active",
    featured: true,
    order: 2,
  },
  {
    id: "annual",
    name: {
      ar: "سنوي",
      en: "Annual",
    },
    description: {
      ar: "باقة تجريبية للاختبار فقط.",
      en: "A fictional demo plan for testing only.",
    },
    duration: {
      value: 1,
      unit: "year",
    },
    price: {
      amount: 276,
      currency: "SAR",
    },
    compareAtPrice: {
      amount: 348,
      currency: "SAR",
    },
    details: {
      format: "markdown",
      content: {
        ar: "### سنوي\nمدة الباقة: سنة واحدة.\n\n- مشاهدة بلا إعلانات\n- مكتبة للمشاهدة دون اتصال\n\n**سعر تجريبي غير حقيقي.**",
        en: "### Annual\nDuration: 1 year.\n\n- Ad-free viewing\n- Offline library\n\n**Fictional demo price.**",
      },
    },
    terms: {
      format: "markdown",
      content: {
        ar: "بيانات تجريبية للعرض والتطوير فقط؛ لا تمثل سعرًا أو اشتراكًا حقيقيًا.",
        en: "Demo data for display and development only; this is not a real price or subscription.",
      },
    },
    attributes: [
      {
        id: "billing-period",
        label: {
          ar: "مدة الفوترة",
          en: "Billing period",
        },
        value: {
          ar: "سنة واحدة",
          en: "1 year",
        },
      },
      {
        id: "currency",
        label: {
          ar: "العملة",
          en: "Currency",
        },
        value: {
          ar: "ريال سعودي",
          en: "Saudi riyal",
        },
      },
      {
        id: "data-mode",
        label: {
          ar: "نوع البيانات",
          en: "Data mode",
        },
        value: {
          ar: "تجريبية",
          en: "Demo",
        },
      },
    ],
    features: [
      {
        ar: "مشاهدة بلا إعلانات",
        en: "Ad-free viewing",
      },
      {
        ar: "مكتبة للمشاهدة دون اتصال",
        en: "Offline library",
      },
    ],
    status: "active",
    featured: false,
    order: 3,
  },
];
