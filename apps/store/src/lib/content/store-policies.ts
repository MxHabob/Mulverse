import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

export type StorePolicySlug = "privacy" | "terms" | "warranty" | "how-to-order";

export type PolicySection = {
  title: string;
  body: string;
  points?: readonly string[];
};

export type StorePolicyDocument = {
  slug: StorePolicySlug;
  href: string;
  title: string;
  lead: string;
  sections: readonly PolicySection[];
};

export type PolicyNavLink = {
  slug: StorePolicySlug;
  href: string;
  title: string;
};

export function getStorePolicyLinks(
  locale: StoreLocale,
): readonly PolicyNavLink[] {
  return [
    {
      slug: "how-to-order",
      href: "/how-to-order",
      title: m.store_policy_how_to_order({}, { locale }),
    },
    {
      slug: "warranty",
      href: "/warranty",
      title: m.store_policy_warranty({}, { locale }),
    },
    {
      slug: "terms",
      href: "/terms",
      title: m.store_policy_terms({}, { locale }),
    },
    {
      slug: "privacy",
      href: "/privacy",
      title: m.store_policy_privacy({}, { locale }),
    },
  ];
}

export function getStorePolicyDocument(
  slug: StorePolicySlug,
  locale: StoreLocale,
): StorePolicyDocument {
  if (locale === "ar") {
    if (slug === "privacy") {
      return {
        slug,
        href: "/privacy",
        title: "سياسة الخصوصية",
        lead: "نلتزم بحماية خصوصيتك ومعالجة الحد الأدنى فقط من البيانات اللازمة لتجهيز طلبك وتفعيل خدمتك، دون إنشاء حسابات مستخدمين أو تخزين بيانات الدفع أو البطاقات على خوادمنا.",
        sections: [
          {
            title: "نطاق هذه السياسة",
            body: "تنطبق سياسة الخصوصية هذه على جميع صفحات متجر مالفيرس، بما في ذلك الكتالوج، ومكتب الطلبات (Order Desk)، وروابط التحقق من الطلبات المعتمدة، وقنوات التواصل المرتبطة بها.",
          },
          {
            title: "البيانات التي تدخلها عند الطلب",
            body: "لا يطلب المتجر تسجيل حساب أو كلمة مرور. أي بيانات تدخلها في صفحة الطلب — مثل بريد التفعيل، أو معرّف الحساب، أو الكمية، أو وسيلة التحويل المختارة، أو الملاحظات الإضافية — تُعالج في متصفحك لإعداد ملخص الطلب ورابط التحقق وإرسالها فقط عبر قناة التواصل التي تختارها.",
          },
          {
            title: "إثباتات الدفع وصور السندات",
            body: "لا يقوم المتجر برفع صور سندات التحويل أو الاحتفاظ بها على خوادم الويب الخاصة به، كما لا يجمع أرقام بطاقات بنكية أو كلمات مرور محافظ. تُرسل صورة السند مباشرة داخل محادثة واتساب مع فريقنا لغرض التحقق من السداد.",
          },
          {
            title: "التخزين المحلي في المتصفح",
            body: "يستخدم المتجر تخزين المتصفح المحلي فقط لحفظ تفضيلات الواجهة الأساسية التي تحسّن تجربتك، وهي:",
            points: [
              "تفضيل اللغة (العربية أو الإنجليزية).",
              "العملة المختارة للعرض (مثل الدولار الأمريكي أو الريال السعودي أو الريال اليمني).",
              "المظهر المرئي (الفاتح أو الداكن).",
            ],
          },
          {
            title: "روابط التحقق وشهادات الطلب",
            body: "عند إنشاء رابط تحقق للطلب أو اعتماد شهادة طلب، تُعرض فقط المعرفات التقنية للطلب وتفاصيل الباقة وحالة الاعتماد والضمان دون نشر بياناتك الشخصية الحساسة للعامة.",
          },
          {
            title: "الأطراف الخارجية وتنفيذ التفعيل",
            body: "تخضع محادثات واتساب وعمليات التحويل عبر المحافظ لسياسات الخصوصية الخاصة بتلك المنصات (مثل واتساب، وجيب، وجوالي، وباينانس). وفي الباقات التي تتطلب تفعيلًا مباشرًا على حسابك الشخصي، يُستخدم معرّف التفعيل مع الجهة المنفذة بالقدر اللازم لإتمام الخدمة فقط. للاستفسار عن الخصوصية: hello@mulverse.com.",
          },
        ],
      };
    }

    if (slug === "terms") {
      return {
        slug,
        href: "/terms",
        title: "شروط الاستخدام",
        lead: "تحكم هذه الشروط استخدامك لمتجر مالفيرس وجميع الطلبات المنفذة عبره. إرسال أي طلب عبر واتساب أو إتمام التحويل يُعد موافقةً صريحةً وكاملةً على هذه الشروط وعلى بنود الباقة المختارة.",
        sections: [
          {
            title: "نطاق المتجر وطبيعة الخدمات",
            body: "يوفر متجر مالفيرس كتالوجًا للخدمات الرقمية يشمل الاشتراكات، والحسابات الخاصة والمشتركة، وترقيات الحسابات الشخصية، وأكواد التفعيل، ومفاتيح وأرصدة الـ API للمطورين. تخضع كل باقة للشروط والمدة وطريقة التسليم الموضحة في صفحتها، إضافةً إلى سياسات المنصة المالكة للخدمة.",
          },
          {
            title: "ضوابط الاستخدام حسب نوع الباقة",
            body: "يلتزم العميل باحترام طبيعة كل منتج وعدم تجاوز حدوده:",
            points: [
              "الحسابات المشتركة: مخصصة للاستخدام ضمن عدد الأجهزة أو الجلسات الموضحة فقط؛ ويُحظر تمامًا تغيير كلمة المرور أو البريد الإلكتروني أو إعدادات الأمان أو التحقق الثنائي أو إضافة/حذف ملفات المستخدمين.",
              "الحسابات الخاصة وترقيات الحساب الشخصي: تمنحك استخدامًا مستقلًا على حسابك أو حساب مخصص لك، مع الالتزام بسياسات الاستخدام العادل ومنع الأتمتة المخالفة أو المشاركة غير المصرح بها.",
              "مفاتيح الـ API والرصيد البرمجي: منتجات تقنية مخصصة للمطورين وليست حسابات استهلاكية؛ وتخضع لحدود المعدل وتوفر النماذج لدى المزود التقني، ولا تُقبل طلبات الإلغاء أو الاسترداد بعد إصدار المفتاح أو تسليمه إذا طُلب بالخطأ.",
              "الأكواد والقسائم الرقمية (Redeem Keys): صالحة للاستخدام لمرة واحدة، وتقع مسؤولية تفعيلها على الحساب الصحيح وفي المنطقة المدعومة على عاتق العميل بمجرد استلام الكود.",
              "الباقات المجمّعة (Combo Bundles): تخضع كل خدمة مشمولة داخل الباقة المجمعة لضوابطها الخاصة الموضحة في تفاصيل العرض.",
            ],
          },
          {
            title: "الأسعار والعملات وخصومات الكميات",
            body: "تُعرض الأسعار بالعملة المختارة وفق أسعار الصرف المعتمدة للعرض، وتشمل أحيانًا خصومات ترويجية أو خصومات كميات تلقائية وفق الحدود الدنيا والقصوى لكل باقة. تخضع جميع الأسعار وحالة المخزون للتحديث اللحظي، ولا يُعد العرض غير المؤكد تجاريًا أو النافد عرض بيع ملزمًا حتى يتم تأكيده رسميًا.",
          },
          {
            title: "فتح واتساب لا يُعد تأكيدًا للدفع",
            body: "تجهيز ملخص الطلب في مكتب الطلبات، أو نسخ بيانات المحفظة، أو فتح محادثة واتساب لا يُعد تأكيدًا للسداد ولا حجزًا للمخزون ولا التزامًا بالتفعيل. يبدأ تنفيذ الطلب فقط بعد إرفاق سند التحويل والتحقق الفعلي من استلام المبلغ وتأكيد التوفر.",
          },
          {
            title: "مسؤولية العميل قبل التحويل",
            body: "يتحمل العميل وحده مسؤولية مراجعة اسم التطبيق، والباقة المختارة، والكمية، وحساب أو بريد التفعيل المطلوب، ووسيلة التحويل المعتمدة (جيب، أو جوالي، أو باينانس) بدقة قبل إجراء أي تحويل. في حال إدخال بريد أو معرّف خاطئ وتم التفعيل عليه، لا يتحمل المتجر مسؤولية الاستبدال أو الاسترجاع.",
          },
          {
            title: "سياسة الاسترجاع والإلغاء",
            body: "نظرًا للطبيعة الرقمية الفورية للمنتجات، لا تُقبل طلبات الاسترجاع النقدي بعد تسليم بيانات الحساب أو الكود أو مفتاح API أو إتمام الترقية على حساب العميل. يُستثنى من ذلك تعذّر التنفيذ الكامل من طرف المتجر قبل التسليم، حيث يُخيَّر العميل بين باقة بديلة مناسبة أو استرداد المبلغ المدفوع عبر نفس وسيلة التحويل.",
          },
          {
            title: "إخلاء المسؤولية وحدود الالتزام",
            body: "لا يتحمل متجر مالفيرس أي مسؤولية عن تعليق الحساب أو تقييده أو فقدان البيانات الناتج عن مخالفة العميل لسياسات المنصة الأم أو ضوابط الباقة، أو عن التغييرات الجوهرية في السياسات والأسعار والأعطال الشاملة الصادرة من الشركة المالكة للخدمة. كما لا تتجاوز مسؤولية المتجر في أي مطالبة قيمة الباقة المؤكدة.",
          },
          {
            title: "التواصل الرسمي",
            body: "تتم جميع الطلبات والمراجعات والاستفسارات الرسمية عبر واتساب المتجر المعتمد أو البريد الإلكتروني hello@mulverse.com.",
          },
        ],
      };
    }

    if (slug === "warranty") {
      return {
        slug,
        href: "/warranty",
        title: "الضمان والاستبدال",
        lead: "يوضّح متجر مالفيرس سياسة الضمان بشفافية كاملة على كل باقة قبل إتمام الطلب؛ ويسري الضمان حصريًا وفق النوع والمدة المعتمدين لتلك الباقة.",
        sections: [
          {
            title: "مستويات الضمان المعتمدة في المتجر",
            body: "يظهر مستوى الضمان بوضوح في بطاقة الباقة وفي ملخص الطلب ضمن أحد التصنيفات الأربعة التالية:",
            points: [
              "ضمان كامل: تغطية مستمرة طوال مدة الباقة المحددة ضد التوقفات أو الأعطال التقنية المشمولة دون تدخل مخالف من العميل.",
              "ضمان استبدال: استبدال الحساب أو الكود عند ثبوت تعذّر عمل الخدمة ضمن فترة التغطية المعلنة.",
              "ضمان محدود: تغطية لفترة زمنية محددة (مثل 24 ساعة، أو 7 أيام، أو 30 يومًا) تكون أقصر من إجمالي مدة الاشتراك، وينتهي الالتزام بانقضائها.",
              "بدون ضمان: باقات تُعرض صراحةً بهذا الوصف (مثل بعض العروض التجريبية أو غير المحدودة)، وتنتهي مسؤولية المتجر فور تسليمها صالحة وقت التسليم.",
            ],
          },
          {
            title: "ما يشمله الضمان",
            body: "في الباقات المشمولة بضمان سارٍ، يغطي المتجر أعطال الوصول أو توقف التفعيل الناتج عن خلل فني من المصدر أو عطل في الحساب المسلّم، وذلك عبر الإصلاح أو إعادة التفعيل أو الاستبدال وفق شروط الباقة.",
          },
          {
            title: "حالات سقوط الضمان وإخلاء المسؤولية",
            body: "يسقط الضمان فورًا ولا يلتزم المتجر بالاستبدال أو التعويض في أي من الحالات الآتية:",
            points: [
              "تغيير كلمة المرور أو البريد الإلكتروني أو رقم الاسترداد أو إعدادات الحماية في الحسابات المشتركة أو المدارة.",
              "مشاركة الحساب الخاص مع أطراف أخرى أو تسجيل الدخول من عدد أجهزة يتجاوز الحد المسموح به للباقة.",
              "مخالفة سياسات الاستخدام العادل للمنصة الأم (مثل استخدام أدوات أتمتة مخالفة أو محتوى محظور يؤدي إلى حظر الحساب).",
              "تقديم بيانات تفعيل خاطئة من العميل، أو طلب استرجاع لمفاتيح API والأكواد بعد تسليمها.",
              "انتهاء مدة الضمان المحددة في الباقة أو في شهادة الطلب المعتمدة، أو التوقفات العالمية الشاملة الصادرة من المنصة الأم.",
            ],
          },
          {
            title: "خطوات طلب المراجعة أو الاستبدال",
            body: "عند مواجهة أي مشكلة فنية خلال فترة ضمان سارية، يرجى مراسلة فريقنا عبر واتساب وتزويدنا بالآتي لتسريع المعالجة:",
            points: [
              "رقم الطلب أو ملخص الطلب الموثّق مع صورة سند التحويل.",
              "البريد أو حساب التفعيل المرتبط بالطلب.",
              "وصف مختصر للمشكلة مع لقطة شاشة واضحة تُظهر رسالة الخطأ أو حالة الحساب.",
            ],
          },
          {
            title: "آلية المعالجة وحدود التعويض",
            body: "تُراجع كل حالة فنيًا بالتنسيق مع المصدر المعتمد للباقة؛ وفي حال ثبوت العطل المشمول بالضمان، يتم الإصلاح أو الاستبدال خلال المدة المناسبة، ولا يتجاوز التعويض في جميع الأحوال قيمة الباقة المدفوعة.",
          },
        ],
      };
    }

    return {
      slug: "how-to-order",
      href: "/how-to-order",
      title: "كيفية الطلب",
      lead: "دليل عملي من اختيار الباقة وحتى التفعيل والتحقق من الطلب عبر متجر مالفيرس ومكتب الطلبات.",
      sections: [
        {
          title: "استعراض الكتالوج ومقارنة الباقات",
          body: "تصفح التطبيقات والباقات المتوفرة في الكتالوج، وقارن بين مدة الاشتراك، ونوع التفعيل (حساب خاص، حساب مشترك، ترقية حسابك الشخصي، كود تفعيل، أو مفتاح API)، ومستوى الضمان الموضح على كل باقة.",
        },
        {
          title: "اختيار العملة والكمية وبيانات التفعيل",
          body: "اختر العملة المناسبة للعرض، وحدد الكمية المطلوبة ضمن الحدود المتاحة للباقة (مع احتساب خصومات الكميات تلقائيًا عند توفرها)، ثم أدخل بريد أو معرّف التفعيل بدقة وأي ملاحظات ضرورية للتنفيذ.",
        },
        {
          title: "مراجعة شروط الباقة ووسيلة التحويل",
          body: "اقرأ تفاصيل وشروط الباقة المعروضة في صفحة الطلب، واختر وسيلة التحويل المناسبة من الوسائل المعتمدة (محفظة جيب، أو محفظة جوالي، أو باينانس). للباقات غير المؤكدة أو النافدة، استخدم زر الاستفسار والمساعدة للتأكد من السعر والتوفر قبل التحويل.",
        },
        {
          title: "إرسال الطلب والموافقة على الشروط",
          body: "بالضغط على «إرسال الطلب عبر واتساب»، فإنك تقر بموافقتك على شروط الاستخدام وسياسة الضمان وضوابط الباقة المختارة، وتُفتح محادثة واتساب متضمنة ملخص طلبك ورابط التحقق الخاص به.",
        },
        {
          title: "إرفاق السند والتأكيد والتفعيل",
          body: "أتمم التحويل عبر محفظتك وأرفق صورة السند مباشرة في محادثة واتساب. يبدأ فريقنا بالتحقق من الاستلام وتفعيل الخدمة وإصدار اعتماد الطلب موضحًا به تاريخ الاعتماد ونهاية الضمان متى ما انطبق.",
        },
      ],
    };
  }

  if (slug === "privacy") {
    return {
      slug,
      href: "/privacy",
      title: "Privacy Policy",
      lead: "We collect only the minimum information needed to prepare and fulfill your order, with no user accounts or server-side payment credential storage.",
      sections: [
        {
          title: "Scope of This Policy",
          body: "This Privacy Policy applies to all pages of Mulverse Store, including the catalog, Order Desk, order verification pages, and associated support channels.",
        },
        {
          title: "Order & Activation Information",
          body: "No account registration or password is required. Details you enter at checkout—such as your activation email, account handle, quantity, selected payment method, or notes—are processed in your browser to compose your order summary and shared only through the channel you choose.",
        },
        {
          title: "Payment Receipts & Attachments",
          body: "Mulverse Store does not upload or store transfer receipt images on its web servers, and never collects bank card numbers or wallet passwords. Receipt screenshots are sent directly inside your WhatsApp conversation with our team for verification.",
        },
        {
          title: "Browser Local Storage",
          body: "Local browser storage is used strictly to preserve essential interface preferences:",
          points: [
            "Preferred language (Arabic or English).",
            "Selected display currency (such as USD, SAR, or YER).",
            "Visual theme (light or dark appearance).",
          ],
        },
        {
          title: "Order Verification & Certificates",
          body: "When an order verification link or approved order certificate is generated, only technical order identifiers, plan details, approval status, and warranty validity are displayed without exposing sensitive personal data.",
        },
        {
          title: "Third-Party Services & Fulfillment",
          body: "WhatsApp conversations and wallet transfers are governed by their respective platform privacy policies (such as WhatsApp, Jaib, Jawali, and Binance). For plans requiring direct activation, your activation handle is used solely to complete fulfillment. Questions: hello@mulverse.com.",
        },
      ],
    };
  }

  if (slug === "terms") {
    return {
      slug,
      href: "/terms",
      title: "Terms of Use",
      lead: "These terms govern your use of Mulverse Store and all orders fulfilled through it. Submitting an order via WhatsApp or completing a transfer constitutes full acceptance of these terms and your selected plan rules.",
      sections: [
        {
          title: "Service Scope & Platform Compliance",
          body: "Mulverse Store offers digital subscriptions, private and shared accounts, personal account upgrades, activation keys, and developer API credits. Each plan is governed by the delivery method, duration, and rules shown on its page, alongside the upstream platform's fair-use policies.",
        },
        {
          title: "Usage Rules by Product Type",
          body: "Customers must comply with the rules specific to the selected product type:",
          points: [
            "Shared accounts: strictly limited to the stated device or session limits; changing passwords, emails, 2FA/security settings, or adding/removing profiles is prohibited.",
            "Private accounts & account upgrades: provide dedicated access while remaining subject to upstream fair-use rules and bans on abusive automation or unauthorized sharing.",
            "Developer API keys & credits: technical products for developers (not consumer accounts), subject to upstream rate limits and model availability, and non-refundable once issued or delivered if ordered by mistake.",
            "Redeem keys & vouchers: single-use digital codes; redeeming on the correct account and supported region is the customer's responsibility once delivered.",
            "Combo bundles: each included service within a bundle remains subject to its individual rules stated in the listing.",
          ],
        },
        {
          title: "Pricing, Currencies & Quantity Discounts",
          body: "Prices are displayed in your selected currency using current display rates and may reflect promotional or automatic bulk-quantity discounts within plan limits. Pricing and stock sync continuously; unconfirmed or out-of-stock listings are not binding offers until officially confirmed.",
        },
        {
          title: "Opening WhatsApp Is Not Payment Confirmation",
          body: "Composing an order summary in Order Desk, copying wallet details, or opening WhatsApp does not confirm payment, reserve inventory, or obligate fulfillment. Processing begins only after receipt verification and live availability confirmation.",
        },
        {
          title: "Customer Verification Before Transfer",
          body: "Customers are solely responsible for verifying the selected app, plan, quantity, activation email/handle, and approved transfer method (Jaib, Jawali, or Binance) prior to transferring funds. Mulverse Store is not responsible for replacing or refunding orders activated on an incorrect handle provided by the customer.",
        },
        {
          title: "Refund & Cancellation Policy",
          body: "Due to the immediate digital nature of our products, completed deliveries—including account credentials, redeem keys, issued API keys, and activated account upgrades—are non-refundable. Exceptions apply only if our team cannot fulfill a confirmed paid order prior to delivery, in which case you may choose a suitable alternative or a full refund via the original transfer method.",
        },
        {
          title: "Disclaimer & Limitation of Liability",
          body: "Mulverse Store is not liable for account suspension, restriction, or data loss caused by customer violation of upstream platform policies or plan rules, nor for upstream policy changes, pricing shifts, or global outages. Total liability in any claim shall never exceed the confirmed value of the order.",
        },
        {
          title: "Official Contact",
          body: "Official orders, reviews, and inquiries are handled exclusively through our verified WhatsApp channel or hello@mulverse.com.",
        },
      ],
    };
  }

  if (slug === "warranty") {
    return {
      slug,
      href: "/warranty",
      title: "Warranty & Replacement",
      lead: "Every plan clearly states its warranty level before checkout. Coverage applies strictly according to the warranty type and duration confirmed for that specific plan.",
      sections: [
        {
          title: "Store Warranty Tiers",
          body: "Each plan displays one of four explicit warranty classifications:",
          points: [
            "Full warranty: continuous coverage throughout the stated plan duration against covered technical failures not caused by customer misuse.",
            "Replacement warranty: replacement of the account or key when a covered service failure is verified within the stated window.",
            "Limited warranty: coverage for a fixed period (such as 24 hours, 7 days, or 30 days) shorter than the full subscription duration.",
            "No warranty: plans explicitly offered without warranty (such as certain trial or unlimited tiers), where responsibility ends upon valid delivery.",
          ],
        },
        {
          title: "What Is Covered",
          body: "For plans with an active warranty, Mulverse Store covers access failures or activation defects originating from the service source or delivered account through repair, re-activation, or replacement in line with plan terms.",
        },
        {
          title: "Exclusions & Voiding Conditions",
          body: "Warranty coverage is void and no replacement or refund applies in the following situations:",
          points: [
            "Changing passwords, emails, recovery details, or security settings on shared or managed accounts.",
            "Sharing private accounts or exceeding stated device and session limits.",
            "Violating upstream platform policies (such as abusive automation or prohibited usage leading to suspension).",
            "Incorrect activation details submitted by the customer, or refund requests for API keys and redeem codes after delivery.",
            "Expiration of the stated warranty period on the plan or order certificate, or global upstream platform outages.",
          ],
        },
        {
          title: "How to Request Replacement or Review",
          body: "For technical issues within an active warranty period, contact our team on WhatsApp and provide:",
          points: [
            "Your order ID or verified order summary along with the transfer receipt.",
            "The activation email or handle linked to the order.",
            "A brief description and clear screenshot showing the error message or account status.",
          ],
        },
        {
          title: "Resolution & Compensation Limits",
          body: "Each claim is technically reviewed with the plan's authorized source. Verified covered issues are resolved via repair or replacement under plan terms, and liability never exceeds the confirmed order value.",
        },
      ],
    };
  }

  return {
    slug: "how-to-order",
    href: "/how-to-order",
    title: "How to Order",
    lead: "A complete walkthrough from selecting a plan in the catalog to verification and activation.",
    sections: [
      {
        title: "Browse & Compare Plans",
        body: "Explore available apps in the catalog and compare subscription durations, activation methods (private account, shared account, personal upgrade, redeem key, or API key), and stated warranty coverage.",
      },
      {
        title: "Select Currency, Quantity & Activation Details",
        body: "Choose your display currency, set your quantity within plan limits (automatic bulk discounts apply where offered), and enter your activation email or handle accurately along with any fulfillment notes.",
      },
      {
        title: "Review Plan Terms & Transfer Method",
        body: "Review the plan details and terms on the checkout page and select an approved transfer method (Jaib Wallet, Jawali Wallet, or Binance). For unconfirmed or out-of-stock plans, use Inquiry & Support before transferring.",
      },
      {
        title: "Submit Order & Accept Terms",
        body: "Clicking Send order via WhatsApp confirms your agreement to our Terms of Use, Warranty Policy, and plan rules, and opens WhatsApp with your verified order summary and verification link.",
      },
      {
        title: "Attach Receipt & Activation",
        body: "Complete your wallet transfer and attach the receipt screenshot directly in WhatsApp. Our team verifies receipt of funds, activates your service, and issues your order approval with warranty validity dates where applicable.",
      },
    ],
  };
}
