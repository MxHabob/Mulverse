import { availableStock, duration, price } from "../shared/builders.js";
import type {
  App,
  Catalog,
  Duration,
  Subscription,
  Text,
} from "../shared/types.js";

type PreviewPlanSpec = {
  id: string;
  groupId?: string;
  name: Text;
  description: Text;
  duration?: Duration;
  amountYer: number;
  creditUsd?: number;
  featured?: boolean;
};

function makePreviewOffer(
  spec: PreviewPlanSpec,
  order: number,
): Subscription {
  return {
    id: spec.id,
    groupId: spec.groupId,
    name: spec.name,
    description: spec.description,
    duration: spec.duration,
    price: price(spec.amountYer, "YER"),
    creditValue:
      spec.creditUsd !== undefined ? price(spec.creditUsd, "USD") : undefined,
    stock: availableStock(),
    quantity: { min: 1 },
    fulfillment: {
      activation: {
        ar: "يُفعّل الطلب وفق بيانات الحساب المقدمة عند مراجعة مكتب الطلبات.",
        en: "Activated per the account details provided upon Order Desk review.",
      },
      delivery: {
        ar: "تسليم وتأكيد يدوي عبر مكتب طلبات مولفيرس.",
        en: "Manual confirmation and fulfillment via Mulverse Order Desk.",
      },
    },
    status: "active",
    dataOrigin: "sample",
    featured: spec.featured ?? order === 1,
    order,
  };
}

function standardMonthlyQuarterlyYearly(params: {
  arLabel: string;
  enLabel: string;
  monthlyYer: number;
  quarterlyYer: number;
  yearlyYer: number;
  arDesc: string;
  enDesc: string;
}): PreviewPlanSpec[] {
  return [
    {
      id: "monthly-1m",
      name: { ar: `${params.arLabel} — شهر واحد`, en: `${params.enLabel} — 1 Month` },
      description: { ar: params.arDesc, en: params.enDesc },
      duration: duration(1, "month"),
      amountYer: params.monthlyYer,
      featured: true,
    },
    {
      id: "quarterly-3m",
      name: { ar: `${params.arLabel} — 3 أشهر`, en: `${params.enLabel} — 3 Months` },
      description: { ar: params.arDesc, en: params.enDesc },
      duration: duration(3, "month"),
      amountYer: params.quarterlyYer,
    },
    {
      id: "annual-1y",
      name: { ar: `${params.arLabel} — سنة كاملة`, en: `${params.enLabel} — 1 Year` },
      description: { ar: params.arDesc, en: params.enDesc },
      duration: duration(1, "year"),
      amountYer: params.yearlyYer,
    },
  ];
}

function apiCreditSpecs(
  brandLabel: string,
  tiers: ReadonlyArray<{ creditUsd: number; amountYer: number; featured?: boolean }>,
): PreviewPlanSpec[] {
  return tiers.map((tier) => {
    const creditText = `$${tier.creditUsd.toLocaleString("en-US")}`;
    return {
      id: `credit-${tier.creditUsd}`,
      groupId: "credit",
      name: {
        ar: `رصيد ${creditText} — ${brandLabel}`,
        en: `${creditText} Credit — ${brandLabel}`,
      },
      description: {
        ar: `مفتاح API برصيد ${creditText} صالح لمدة شهر واحد للاستخدام البرمجي.`,
        en: `Developer API key loaded with ${creditText} credit for 1-month usage.`,
      },
      duration: duration(1, "month"),
      creditUsd: tier.creditUsd,
      amountYer: tier.amountYer,
      featured: tier.featured,
    };
  });
}

const previewSpecsBySlug: Record<string, readonly PreviewPlanSpec[]> = {
  chatgpt: [
    {
      id: "plus-vip-gpay-1m",
      groupId: "plus",
      name: { ar: "ChatGPT Plus — شهر واحد", en: "ChatGPT Plus — 1 Month" },
      description: {
        ar: "اشتراك ChatGPT Plus لمدة شهر واحد مع أولوية الوصول للنماذج المتقدمة.",
        en: "1-month ChatGPT Plus access to flagship OpenAI models and tools.",
      },
      duration: duration(1, "month"),
      amountYer: 11500,
      featured: true,
    },
    {
      id: "plus-official-upgrade-1m",
      groupId: "plus",
      name: { ar: "ترقية ChatGPT Plus الرسمية — شهر", en: "Official ChatGPT Plus Upgrade — 1 Month" },
      description: {
        ar: "ترقية رسمية على حسابك الشخصي لمدة شهر واحد.",
        en: "Official 1-month Plus upgrade applied to your personal account.",
      },
      duration: duration(1, "month"),
      amountYer: 13000,
    },
    {
      id: "plus-go-code-3m",
      groupId: "plus",
      name: { ar: "ChatGPT Plus — 3 أشهر", en: "ChatGPT Plus — 3 Months" },
      description: {
        ar: "اشتراك ChatGPT Plus ممتد لمدة 3 أشهر.",
        en: "Extended 3-month ChatGPT Plus plan.",
      },
      duration: duration(3, "month"),
      amountYer: 33000,
    },
    {
      id: "business-slot-24h-1m",
      groupId: "business",
      name: { ar: "ChatGPT Business — مقعد شهري", en: "ChatGPT Business — 1 Month Seat" },
      description: {
        ar: "مقعد عمل ChatGPT Business لمدة شهر واحد للفرق والأعمال.",
        en: "1-month ChatGPT Business workspace seat for teams.",
      },
      duration: duration(1, "month"),
      amountYer: 16500,
    },
    {
      id: "business-extended-2m",
      groupId: "business",
      name: { ar: "ChatGPT Business — شهران", en: "ChatGPT Business — 2 Months" },
      description: {
        ar: "تمديد مقعد ChatGPT Business لمدة شهرين متواصلين.",
        en: "2-month ChatGPT Business workspace extension.",
      },
      duration: duration(2, "month"),
      amountYer: 31500,
    },
    {
      id: "pro-100-7d-1m",
      groupId: "pro",
      name: { ar: "ChatGPT Pro — شهر واحد", en: "ChatGPT Pro — 1 Month" },
      description: {
        ar: "فئة ChatGPT Pro للاستخدام المكثف والقدرات البحثية المتقدمة.",
        en: "1-month ChatGPT Pro tier for heavy research and reasoning workloads.",
      },
      duration: duration(1, "month"),
      amountYer: 95000,
    },
  ],
  "api-gpt": apiCreditSpecs("API GPT", [
    { creditUsd: 10, amountYer: 5500 },
    { creditUsd: 30, amountYer: 15500 },
    { creditUsd: 50, amountYer: 25500 },
    { creditUsd: 100, amountYer: 49000, featured: true },
    { creditUsd: 200, amountYer: 96000 },
    { creditUsd: 300, amountYer: 142000 },
    { creditUsd: 500, amountYer: 235000 },
    { creditUsd: 1000, amountYer: 460000 },
  ]),
  "deepseek-api": apiCreditSpecs("DeepSeek API", [
    { creditUsd: 10, amountYer: 5500 },
    { creditUsd: 25, amountYer: 13500, featured: true },
    { creditUsd: 50, amountYer: 26000 },
    { creditUsd: 100, amountYer: 50000 },
  ]),
  "qwen-api": apiCreditSpecs("Qwen API", [
    { creditUsd: 10, amountYer: 5500 },
    { creditUsd: 25, amountYer: 13500, featured: true },
    { creditUsd: 50, amountYer: 26000 },
    { creditUsd: 100, amountYer: 50000 },
  ]),
  claude: [
    {
      id: "claude-pro-1m",
      name: { ar: "Claude Pro — شهر واحد", en: "Claude Pro — 1 Month" },
      description: {
        ar: "وصول كامل إلى Claude Pro وحدود استخدام موسعة للكتابة والبرمجة.",
        en: "Full Claude Pro access with expanded limits for writing and coding.",
      },
      duration: duration(1, "month"),
      amountYer: 12000,
      featured: true,
    },
    {
      id: "claude-pro-3m",
      name: { ar: "Claude Pro — 3 أشهر", en: "Claude Pro — 3 Months" },
      description: {
        ar: "اشتراك Claude Pro ممتد لمدة 3 أشهر متواصلة.",
        en: "3-month continuous Claude Pro subscription.",
      },
      duration: duration(3, "month"),
      amountYer: 34500,
    },
    {
      id: "claude-max-1m",
      name: { ar: "Claude Max — شهر واحد", en: "Claude Max — 1 Month" },
      description: {
        ar: "باقة Claude Max بسعة استخدام أعلى للمشاريع الهندسية المكثفة.",
        en: "Claude Max tier with higher capacity for intensive engineering tasks.",
      },
      duration: duration(1, "month"),
      amountYer: 54000,
    },
  ],
  gemini: standardMonthlyQuarterlyYearly({
    arLabel: "Gemini Advanced",
    enLabel: "Gemini Advanced",
    monthlyYer: 11000,
    quarterlyYer: 31500,
    yearlyYer: 115000,
    arDesc: "وصول متقدم لنماذج Gemini مع أدوات التحليل والمستندات.",
    enDesc: "Advanced Gemini model access for reasoning, docs, and media.",
  }),
  elevenlabs: [
    {
      id: "redeem-131k",
      name: { ar: "رصيد ElevenLabs 131K (كود استرداد)", en: "ElevenLabs 131K Credit Code" },
      description: {
        ar: "كود استرداد رصيد 131K لتوليد الصوت والدبلجة على حسابك.",
        en: "Redeemable 131K voice credit code for your ElevenLabs account.",
      },
      duration: duration(1, "month"),
      amountYer: 6500,
      featured: true,
    },
    {
      id: "redeem-300k",
      name: { ar: "رصيد ElevenLabs 300K (كود استرداد)", en: "ElevenLabs 300K Credit Code" },
      description: {
        ar: "كود استرداد رصيد 300K لإنتاج الصوت والمحتوى.",
        en: "Redeemable 300K voice credit code for audio production.",
      },
      duration: duration(1, "month"),
      amountYer: 14000,
    },
    {
      id: "redeem-1m",
      name: { ar: "رصيد ElevenLabs 1M (كود استرداد)", en: "ElevenLabs 1M Credit Code" },
      description: {
        ar: "كود استرداد رصيد مليون (1M) للمشاريع الصوتية الكبيرة.",
        en: "Redeemable 1M voice credit code for high-volume audio projects.",
      },
      duration: duration(1, "month"),
      amountYer: 39000,
    },
  ],
  cursor: [
    {
      id: "cursor-pro-1m",
      name: { ar: "Cursor Pro — شهر واحد", en: "Cursor Pro — 1 Month" },
      description: {
        ar: "بيئة البرمجة الذكية Cursor Pro مع إكمال وتوليد الأكواد.",
        en: "Cursor Pro AI code editor with agentic editing and completions.",
      },
      duration: duration(1, "month"),
      amountYer: 11500,
      featured: true,
    },
    {
      id: "cursor-pro-3m",
      name: { ar: "Cursor Pro — 3 أشهر", en: "Cursor Pro — 3 Months" },
      description: {
        ar: "اشتراك Cursor Pro لمدة 3 أشهر للمطورين.",
        en: "3-month Cursor Pro developer subscription.",
      },
      duration: duration(3, "month"),
      amountYer: 33000,
    },
    {
      id: "cursor-pro-1y",
      name: { ar: "Cursor Pro — سنة كاملة", en: "Cursor Pro — 1 Year" },
      description: {
        ar: "اشتراك سنوي كامل لبيئة Cursor Pro.",
        en: "Full 1-year Cursor Pro subscription.",
      },
      duration: duration(1, "year"),
      amountYer: 118000,
    },
  ],
  canva: standardMonthlyQuarterlyYearly({
    arLabel: "Canva Pro",
    enLabel: "Canva Pro",
    monthlyYer: 3500,
    quarterlyYer: 9500,
    yearlyYer: 32000,
    arDesc: "مكتبة Canva Pro الكاملة وأدوات التصميم والذكاء الاصطناعي.",
    enDesc: "Full Canva Pro templates, brand kits, and design tools.",
  }),
  netflix: [
    {
      id: "netflix-uhd-1m",
      name: { ar: "Netflix 4K UHD — شهر واحد", en: "Netflix 4K UHD — 1 Month" },
      description: {
        ar: "مشاهدة عالية الدقة 4K لمدة شهر واحد.",
        en: "1-month Ultra HD 4K streaming access.",
      },
      duration: duration(1, "month"),
      amountYer: 4500,
      featured: true,
    },
    {
      id: "netflix-uhd-3m",
      name: { ar: "Netflix 4K UHD — 3 أشهر", en: "Netflix 4K UHD — 3 Months" },
      description: {
        ar: "مشاهدة عالية الدقة 4K لمدة 3 أشهر.",
        en: "3-month Ultra HD 4K streaming access.",
      },
      duration: duration(3, "month"),
      amountYer: 12500,
    },
    {
      id: "netflix-uhd-6m",
      name: { ar: "Netflix 4K UHD — 6 أشهر", en: "Netflix 4K UHD — 6 Months" },
      description: {
        ar: "مشاهدة عالية الدقة 4K لمدة 6 أشهر.",
        en: "6-month Ultra HD 4K streaming access.",
      },
      duration: duration(6, "month"),
      amountYer: 24000,
    },
  ],
  youtube: standardMonthlyQuarterlyYearly({
    arLabel: "YouTube Premium",
    enLabel: "YouTube Premium",
    monthlyYer: 3000,
    quarterlyYer: 8500,
    yearlyYer: 29000,
    arDesc: "مشاهدة بلا إعلانات وتشغيل بالخلفية مع YouTube Music.",
    enDesc: "Ad-free viewing, background playback, and YouTube Music.",
  }),
  capcut: standardMonthlyQuarterlyYearly({
    arLabel: "CapCut Pro",
    enLabel: "CapCut Pro",
    monthlyYer: 4000,
    quarterlyYer: 11000,
    yearlyYer: 38000,
    arDesc: "مؤثرات وتصدير عالي الدقة وأدوات مونتاج CapCut Pro.",
    enDesc: "CapCut Pro effects, AI editing tools, and clean exports.",
  }),
  adobe: standardMonthlyQuarterlyYearly({
    arLabel: "Adobe Creative Cloud",
    enLabel: "Adobe Creative Cloud",
    monthlyYer: 12500,
    quarterlyYer: 35000,
    yearlyYer: 128000,
    arDesc: "حزمة تطبيقات Adobe الإبداعية الكاملة مع التخزين السحابي.",
    enDesc: "Full Adobe Creative Cloud suite with cloud workspace.",
  }),
  spotify: standardMonthlyQuarterlyYearly({
    arLabel: "Spotify Premium",
    enLabel: "Spotify Premium",
    monthlyYer: 2800,
    quarterlyYer: 7800,
    yearlyYer: 27000,
    arDesc: "استماع بلا إعلانات وبجودة عالية مع التحميل دون إنترنت.",
    enDesc: "Ad-free high-quality audio streaming with offline downloads.",
  }),
  notion: standardMonthlyQuarterlyYearly({
    arLabel: "Notion Plus",
    enLabel: "Notion Plus",
    monthlyYer: 5500,
    quarterlyYer: 15500,
    yearlyYer: 56000,
    arDesc: "مساحات عمل وصفحات غير محدودة مع Notion Plus.",
    enDesc: "Unlimited workspaces, blocks, and collaboration on Notion Plus.",
  }),
  figma: standardMonthlyQuarterlyYearly({
    arLabel: "Figma Professional",
    enLabel: "Figma Professional",
    monthlyYer: 8000,
    quarterlyYer: 22500,
    yearlyYer: 82000,
    arDesc: "ملفات ومكتبات تصميم مشتركة وأدوات Dev Mode في Figma.",
    enDesc: "Shared design libraries, unlimited files, and Dev Mode in Figma.",
  }),
  "microsoft-365": [
    {
      id: "m365-personal-1y",
      name: { ar: "Microsoft 365 شخصي — سنة", en: "Microsoft 365 Personal — 1 Year" },
      description: {
        ar: "تطبيقات Office الكاملة مع مساحة OneDrive لمدة سنة.",
        en: "Full Office desktop apps and OneDrive cloud storage for 1 year.",
      },
      duration: duration(1, "year"),
      amountYer: 26000,
      featured: true,
    },
    {
      id: "m365-family-1y",
      name: { ar: "Microsoft 365 عائلي — سنة", en: "Microsoft 365 Family — 1 Year" },
      description: {
        ar: "اشتراك عائلي لعدة أجهزة ومستخدمين لمدة سنة كاملة.",
        en: "1-year multi-user Microsoft 365 Family subscription.",
      },
      duration: duration(1, "year"),
      amountYer: 38000,
    },
  ],
  windows: [
    {
      id: "win11-pro-key",
      name: { ar: "مفتاح تفعيل Windows 11 Pro", en: "Windows 11 Pro License Key" },
      description: {
        ar: "مفتاح تفعيل رقمي لنظام Windows 11 Pro لجهاز واحد.",
        en: "Digital Windows 11 Pro activation key for a single PC.",
      },
      amountYer: 9500,
      featured: true,
    },
    {
      id: "win10-pro-key",
      name: { ar: "مفتاح تفعيل Windows 10 Pro", en: "Windows 10 Pro License Key" },
      description: {
        ar: "مفتاح تفعيل رقمي لنظام Windows 10 Pro لجهاز واحد.",
        en: "Digital Windows 10 Pro activation key for a single PC.",
      },
      amountYer: 8500,
    },
  ],
  icloud: [
    {
      id: "icloud-200gb-1m",
      name: { ar: "iCloud+ 200GB — شهر واحد", en: "iCloud+ 200GB — 1 Month" },
      description: {
        ar: "سعة تخزين 200 جيجابايت ومزايا iCloud+ لشهر واحد.",
        en: "200GB cloud storage and iCloud+ privacy tools for 1 month.",
      },
      duration: duration(1, "month"),
      amountYer: 2500,
      featured: true,
    },
    {
      id: "icloud-2tb-1m",
      name: { ar: "iCloud+ 2TB — شهر واحد", en: "iCloud+ 2TB — 1 Month" },
      description: {
        ar: "سعة تخزين 2 تيرابايت ومزايا iCloud+ لشهر واحد.",
        en: "2TB cloud storage and iCloud+ privacy tools for 1 month.",
      },
      duration: duration(1, "month"),
      amountYer: 6000,
    },
    {
      id: "icloud-2tb-1y",
      name: { ar: "iCloud+ 2TB — سنة كاملة", en: "iCloud+ 2TB — 1 Year" },
      description: {
        ar: "سعة تخزين 2 تيرابايت لمدة سنة كاملة.",
        en: "2TB iCloud+ storage subscription for 1 full year.",
      },
      duration: duration(1, "year"),
      amountYer: 65000,
    },
  ],
  telegram: [
    {
      id: "tg-premium-3m",
      name: { ar: "Telegram Premium — 3 أشهر", en: "Telegram Premium — 3 Months" },
      description: {
        ar: "تفعيل Telegram Premium لمدة 3 أشهر بمزايا الرفع والترجمة والملصقات.",
        en: "3-month Telegram Premium with faster uploads and voice-to-text.",
      },
      duration: duration(3, "month"),
      amountYer: 7500,
      featured: true,
    },
    {
      id: "tg-premium-6m",
      name: { ar: "Telegram Premium — 6 أشهر", en: "Telegram Premium — 6 Months" },
      description: {
        ar: "تفعيل Telegram Premium لمدة 6 أشهر.",
        en: "6-month Telegram Premium subscription.",
      },
      duration: duration(6, "month"),
      amountYer: 13500,
    },
    {
      id: "tg-premium-1y",
      name: { ar: "Telegram Premium — سنة كاملة", en: "Telegram Premium — 1 Year" },
      description: {
        ar: "تفعيل Telegram Premium لمدة سنة كاملة.",
        en: "1-year Telegram Premium subscription.",
      },
      duration: duration(1, "year"),
      amountYer: 24000,
    },
  ],
};

function buildCategoryFallbackSpecs(app: App): PreviewPlanSpec[] {
  const arName =
    typeof app.name === "string" ? app.name : (app.name.ar ?? app.name.en ?? app.slug);
  const enName =
    typeof app.name === "string" ? app.name : (app.name.en ?? app.name.ar ?? app.slug);

  if (app.categoryId === "ai") {
    return standardMonthlyQuarterlyYearly({
      arLabel: `${arName} Pro`,
      enLabel: `${enName} Pro`,
      monthlyYer: 10500,
      quarterlyYer: 29500,
      yearlyYer: 108000,
      arDesc: `باقة ${arName} الاحترافية بحدود استخدام موسعة وأولوية معالجة.`,
      enDesc: `Professional ${enName} tier with expanded usage limits and priority access.`,
    });
  }

  if (app.categoryId === "design") {
    return standardMonthlyQuarterlyYearly({
      arLabel: `${arName} Pro`,
      enLabel: `${enName} Pro`,
      monthlyYer: 6500,
      quarterlyYer: 18500,
      yearlyYer: 68000,
      arDesc: `وصول كامل إلى أدوات ومكتبات وتصدير ${arName}.`,
      enDesc: `Full access to ${enName} creative tools, assets, and exports.`,
    });
  }

  if (app.categoryId === "entertainment" || app.categoryId === "music") {
    return standardMonthlyQuarterlyYearly({
      arLabel: `${arName} Premium`,
      enLabel: `${enName} Premium`,
      monthlyYer: 3500,
      quarterlyYer: 9800,
      yearlyYer: 34000,
      arDesc: `اشتراك ${arName} بجودة عالية ودون إعلانات.`,
      enDesc: `Ad-free high-quality ${enName} subscription.`,
    });
  }

  if (app.categoryId === "security") {
    return [
      {
        id: "monthly-1m",
        name: { ar: `${arName} — شهر واحد`, en: `${enName} — 1 Month` },
        description: {
          ar: `حماية واتصال مشفر عبر ${arName} لمدة شهر واحد.`,
          en: `1-month encrypted protection and privacy via ${enName}.`,
        },
        duration: duration(1, "month"),
        amountYer: 4000,
        featured: true,
      },
      {
        id: "semi-annual-6m",
        name: { ar: `${arName} — 6 أشهر`, en: `${enName} — 6 Months` },
        description: {
          ar: `اشتراك ${arName} لمدة 6 أشهر.`,
          en: `6-month ${enName} subscription.`,
        },
        duration: duration(6, "month"),
        amountYer: 19000,
      },
      {
        id: "annual-1y",
        name: { ar: `${arName} — سنة كاملة`, en: `${enName} — 1 Year` },
        description: {
          ar: `حماية سنوية كاملة عبر ${arName}.`,
          en: `Full 1-year ${enName} protection plan.`,
        },
        duration: duration(1, "year"),
        amountYer: 34000,
      },
    ];
  }

  if (app.categoryId === "learning") {
    return standardMonthlyQuarterlyYearly({
      arLabel: `${arName} Plus`,
      enLabel: `${enName} Plus`,
      monthlyYer: 4500,
      quarterlyYer: 12500,
      yearlyYer: 42000,
      arDesc: `وصول غير محدود لمحتوى وأدوات التعلم في ${arName}.`,
      enDesc: `Unlimited access to courses and study tools on ${enName}.`,
    });
  }

  return standardMonthlyQuarterlyYearly({
    arLabel: `${arName} Pro`,
    enLabel: `${enName} Pro`,
    monthlyYer: 7000,
    quarterlyYer: 19500,
    yearlyYer: 72000,
    arDesc: `اشتراك ${arName} للأعمال والإنتاجية والمزايا المتقدمة.`,
    enDesc: `${enName} Pro plan for productivity and advanced workflow tools.`,
  });
}

/**
 * Generates an isolated local/staging preview catalog in YER for all 64 apps.
 * Never exported as `starterCatalog` and strictly tagged `dataOrigin: "sample"`
 * so preview offers cannot be promoted to live commercial offers in production.
 */
export function createLocalPreviewCatalog(baseCatalog: Catalog): Catalog {
  const previewApps: App[] = baseCatalog.apps.map((app) => {
    const specs =
      previewSpecsBySlug[app.slug] ?? buildCategoryFallbackSpecs(app);
    const previewSubs = specs.map((spec, idx) => makePreviewOffer(spec, idx + 1));

    const validGroupIds = new Set(
      previewSubs.map((sub) => sub.groupId).filter(Boolean),
    );
    const offerGroups =
      app.offerGroups?.filter((group) => validGroupIds.has(group.id)) ??
      undefined;

    return {
      ...app,
      status: "active",
      offerGroups: offerGroups?.length ? offerGroups : undefined,
      subscriptions: previewSubs,
    };
  });

  return {
    categories: baseCatalog.categories,
    apps: previewApps,
    isDemo: true,
  };
}
