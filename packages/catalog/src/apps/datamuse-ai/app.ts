import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "codex-astra-api",
  slug: "codex-astra-api",
  aliases: ["openai", "openai-api", "codex-api"],
  name: {
    ar: "Codex Astra API",
    en: "Codex Astra API",
  },
  description: {
    ar: "أرصدة API متدرجة من $10 حتى $1000 لمدة شهر واحد بضمان كامل للمطورين.",
    en: "Tiered API credit balances from $10 to $1,000 with 1-month validity and full warranty for developers.",
  },
  categoryId: "api",
  status: "active",
  brand: {
    monogram: "API",
    background: "#0d1f29",
    foreground: "#56d4ef",
  },
  offerGroups: [
    {
      id: "credit",
      label: { ar: "فئات الرصيد", en: "Credit Tiers" },
      description: {
        ar: "اختر قيمة الرصيد المناسبة لاستخدامك البرمجي مع ضمان كامل لمدة شهر.",
        en: "Pick the credit tier that fits your API workload with 1-month full warranty.",
      },
      order: 1,
    },
  ],
  details: {
    format: "markdown",
    content: {
      ar: "### Codex Astra API\nمفاتيح وأرصدة **Codex Astra API** بفئات متعددة تبدأ من **$10** وتصل إلى **$1,000**.\n\n- مدة الصلاحية لجميع الفئات: **شهر واحد**.\n- جميع الفئات مشمولة بـ **ضمان كامل** طوال مدة الصلاحية.\n- فئات **$500** و**$1,000** أسعارها مؤكدة بينما عدد المخزون الدقيق بانتظار التأكيد النهائي.",
      en: "### Codex Astra API\n**Codex Astra API** credit balances spanning **$10** up to **$1,000** under a single developer-friendly listing.\n\n- Validity across all tiers: **1 month**.\n- Every tier carries a **full warranty** for the 1-month duration.\n- **$500** and **$1,000** tiers have confirmed prices with exact stock counts awaiting final confirmation.",
    },
  },
  attributes: [
    {
      id: "category",
      label: { ar: "الفئة", en: "Category" },
      value: { ar: "مفاتيح وأرصدة API", en: "API Keys & Credits" },
    },
    {
      id: "credit-range",
      label: { ar: "نطاق الرصيد", en: "Credit range" },
      value: { ar: "$10 – $1,000", en: "$10 – $1,000" },
    },
    {
      id: "warranty",
      label: { ar: "الضمان", en: "Warranty" },
      value: { ar: "ضمان كامل (شهر واحد)", en: "Full warranty (1 month)" },
    },
  ],
  searchTerms: [
    "codex",
    "astra",
    "codex astra",
    "api",
    "api key",
    "openai api",
    "credit",
    "رصيد api",
    "مفتاح api",
    "كودكس",
  ],
  featured: true,
  order: 1,
};
