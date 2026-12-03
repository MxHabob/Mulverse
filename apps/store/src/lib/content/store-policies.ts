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
  eyebrow: string;
  title: string;
  lead: string;
  sections: readonly PolicySection[];
};

export type PolicyNavLink = {
  slug: StorePolicySlug;
  href: string;
  title: string;
};

export function getStorePolicyLinks(locale: StoreLocale): readonly PolicyNavLink[] {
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
        eyebrow: "Mulverse Store · الخصوصية",
        title: "سياسة الخصوصية",
        lead: "يعمل متجر مولفيرس كواجهة كتالوج ومكتب طلبات محلي دون حسابات مستخدمين أو تخزين خادمي لبيانات الدفع.",
        sections: [
          {
            title: "بيانات الطلب والتفعيل",
            body: "أي بريد أو اسم حساب أو ملاحظة تدخلها في مكتب الطلبات تُستخدم فقط داخل متصفحك لتجهيز نص رسالة واتساب. لا يقوم المتجر بحفظها أو إرسالها إلى خادم خلفي.",
          },
          {
            title: "صورة سند التحويل",
            body: "عند اختيار صورة سند التحويل، تتم معاينتها محليًا على جهازك فقط عبر ذاكرة المتصفح المؤقتة (Object URL)، وتُزال فورًا عند ضغطك على «إزالة» أو إغلاق الصفحة. لا تُرفع الصورة إلى أي خادم تابع للمتجر، وتصل إلينا فقط إذا قمت بمشاركتها أو إرفاقها يدويًا داخل محادثة واتساب.",
          },
          {
            title: "التخزين المحلي في المتصفح",
            body: "يستخدم المتجر تخزين المتصفح المحلي فقط لحفظ تفضيلات الواجهة الأساسية:",
            points: [
              "اختيار اللغة (العربية أو الإنجليزية) والمظهر (الفاتح أو الداكن).",
              "مرجع الطلب المؤقت للجلسة (MV-XXXXXX) في sessionStorage لتوحيد المرجع أثناء تجهيز طلبك.",
            ],
          },
          {
            title: "قنوات التواصل الخارجية",
            body: "عند انتقالك إلى واتساب (+967773871345) لإرسال الطلب أو الاستفسار، تخضع المحادثة ومرفقاتها لسياسة الخصوصية وشروط منصة واتساب. للاستفسار عن الخصوصية يمكنك مراسلتنا عبر hello@mulverse.com.",
          },
        ],
      };
    }

    if (slug === "terms") {
      return {
        slug,
        href: "/terms",
        eyebrow: "Mulverse Store · الشروط",
        title: "شروط الاستخدام",
        lead: "توضح هذه الشروط طبيعة العروض المعروضة داخل متجر مولفيرس وآلية التعامل مع الطلبات عبر Mulverse Order Desk.",
        sections: [
          {
            title: "طبيعة الكتالوج والأسعار",
            body: "المنتجات والباقات المعروضة كقائمة مرجعية أو معاينة هي بيانات تعريفية غير ملزمة تجاريًا ولا تمثل عرض بيع نهائيًا حتى تُعتمد أسعارها وتوفرها وشروطها رسميًا.",
          },
          {
            title: "عدم اعتبار فتح واتساب تأكيدًا للدفع",
            body: "تجهيز ملخص الطلب، أو نسخ رقم المحفظة، أو معاينة صورة السند، أو فتح محادثة واتساب لا يُعد تأكيدًا للدفع ولا حجزًا للمخزون ولا التزامًا بالتفعيل حتى يراجع الفريق الطلب ويتحقق من استلام الحوالة.",
          },
          {
            title: "مسؤولية التحقق قبل التحويل",
            body: "يلتزم العميل بمراجعة اسم المنتج والباقة والكمية ورقم المحفظة المعتمد (773871345 لمحفظة جيب أو جوالي) وحساب التفعيل بدقة، والتأكد من السعر النهائي وتوفر الخيار عبر واتساب للباقات غير المعتمدة أو النافدة قبل أي تحويل مالي.",
          },
          {
            title: "التواصل والمساعدة",
            body: "جميع الطلبات والاستفسارات الرسمية تتم عبر واتساب الطلبات والدعم (+967773871345) أو البريد الإلكتروني hello@mulverse.com.",
          },
        ],
      };
    }

    if (slug === "warranty") {
      return {
        slug,
        href: "/warranty",
        eyebrow: "Mulverse Store · الضمان",
        title: "الضمان والاستبدال",
        lead: "لا يفرض المتجر ضمانًا عامًا موحدًا أو تلقائيًا؛ تُطبَّق شروط الضمان والاستبدال فقط وفق ما يُعتمد صراحةً لكل عرض مؤكد.",
        sections: [
          {
            title: "نطاق الضمان المعتمد",
            body: "يسري الضمان أو الاستبدال فقط على الطلبات المكتملة لعروض تحمل تسعيرًا وحالة تجارية معتمدة، وضمن المدة والشروط المذكورة بوضوح في تلك الباقة وقت تأكيد الطلب.",
          },
          {
            title: "العروض المرجعية وغير المعتمدة",
            body: "الباقات المعروضة كمرجع مبدئي أو قيد التأكيد لا تعرض ضمانًا مفعّلًا ولا يترتب عليها أي التزام ضمان أو تعويض قبل اعتمادها التجاري الصريح وتأكيد الطلب عبر الفريق.",
          },
          {
            title: "آلية طلب المراجعة أو الاستبدال",
            body: "عند وجود خلل في تفعيل أو استمرار خدمة ضمن نطاق ضمان مؤكد، يرجى التواصل مع مكتب الطلبات عبر واتساب (+967773871345) مع تزويدنا بالبيانات التالية:",
            points: [
              "مرجع الطلب (MV-XXXXXX) وصورة سند التحويل المعتمدة.",
              "اسم المنتج والباقة وحساب التفعيل المعني.",
              "وصف مختصر للمشكلة أو لقطة شاشة توضح الحالة للمراجعة.",
            ],
          },
          {
            title: "حدود الالتزام",
            body: "تخضع كل حالة مراجعة لشروط الباقة المعتمدة والتحقق الفني من سبب المشكلة، ولا يقدم المتجر وعود تعويض أو استرداد خارجة عما تم تأكيده للعميل عند إتمام الطلب.",
          },
        ],
      };
    }

    return {
      slug: "how-to-order",
      href: "/how-to-order",
      eyebrow: "Mulverse Store · دليل الطلب",
      title: "كيفية الطلب",
      lead: "أربع خطوات واضحة لمراجعة الباقة، وتجهيز التحويل المحلي، وإرسال طلبك عبر واتساب مع إرفاق السند يدويًا.",
      sections: [
        {
          title: "1. اختيار المنتج والباقة",
          body: "تصفح الكتالوج واختر التطبيق والباقة المناسبة. راقب شارة الحالة لمعرفة إن كانت الباقة معتمدة تجاريًا أم معروضة كقائمة مرجعية أو نافدة المخزون.",
        },
        {
          title: "2. مراجعة الكمية والمحفظة في Mulverse Order Desk",
          body: "حدد الكمية المطلوبة، واختر وسيلة التحويل (محفظة جيب: 773871345 أو محفظة جوالي: 773871345). إذا كان السعر غير معتمد أو نفد المخزون، استخدم زر «الاستفسار والمساعدة» أولًا قبل إجراء أي تحويل.",
        },
        {
          title: "3. التحويل ومعاينة السند محليًا",
          body: "بعد إتمام التحويل للطلبات المؤكدة، يمكنك اختيار صورة سند التحويل في صفحة الطلب لمعاينتها محليًا والتأكد من وضوح البيانات قبل الإرسال.",
        },
        {
          title: "4. الإرسال عبر واتساب وإرفاق السند يدويًا",
          body: "اضغط «إرسال الطلب عبر واتساب» (أو «مشاركة السند وتفاصيل الطلب» على الأجهزة الداعمة لـ Web Share)، ثم أرفق صورة السند يدويًا داخل المحادثة مع مرجع الطلب. يبدأ التنفيذ فقط بعد مراجعة الفريق وتأكيد الاستلام.",
        },
      ],
    };
  }

  if (slug === "privacy") {
    return {
      slug,
      href: "/privacy",
      eyebrow: "Mulverse Store · Privacy",
      title: "Privacy Policy",
      lead: "Mulverse Store operates as a client-side catalog and local order desk without user accounts or server-side payment storage.",
      sections: [
        {
          title: "Order & Activation Input",
          body: "Any activation email, handle, or note you enter in the Order Desk is formatted strictly in your browser to compose your WhatsApp message. It is not stored on a store backend.",
        },
        {
          title: "Transfer Receipt Images",
          body: "Selected receipt images are previewed locally on your device using temporary browser memory (Object URL) and cleared immediately when removed or when the page closes. Images are never uploaded to our servers and are only sent if you manually attach or share them in WhatsApp.",
        },
        {
          title: "Browser Local Storage",
          body: "Browser storage is used strictly for essential interface preferences:",
          points: [
            "Language preference (Arabic or English) and appearance theme (light or dark).",
            "A temporary session order reference (MV-XXXXXX) in sessionStorage while preparing your request.",
          ],
        },
        {
          title: "External Messaging Channel",
          body: "When you choose to open WhatsApp (+967773871345) to send an order or inquiry, your conversation and any attached files are governed by WhatsApp's own privacy policy. For privacy questions, contact hello@mulverse.com.",
        },
      ],
    };
  }

  if (slug === "terms") {
    return {
      slug,
      href: "/terms",
      eyebrow: "Mulverse Store · Terms",
      title: "Terms of Use",
      lead: "These terms outline the scope of listings in Mulverse Store and how requests are handled through Mulverse Order Desk.",
      sections: [
        {
          title: "Catalog Listings & Confirmation",
          body: "Items displayed as reference or preview listings are informational only and do not constitute a binding commercial offer until pricing, stock availability, and terms are officially confirmed.",
        },
        {
          title: "Opening WhatsApp Is Not Payment Confirmation",
          body: "Generating an order summary, copying a wallet number, previewing a receipt image, or opening WhatsApp does not confirm payment, reserve stock, or complete an order until our team verifies receipt of funds and confirms availability.",
        },
        {
          title: "Verification Before Transfer",
          body: "Customers are responsible for checking the selected product, plan, quantity, official wallet number (773871345 for Jaib or Jawali), and activation handle, and for confirming final pricing via WhatsApp before transferring funds for any unconfirmed or out-of-stock listing.",
        },
        {
          title: "Official Contact",
          body: "Official order requests and support inquiries are handled via WhatsApp (+967773871345) or email at hello@mulverse.com.",
        },
      ],
    };
  }

  if (slug === "warranty") {
    return {
      slug,
      href: "/warranty",
      eyebrow: "Mulverse Store · Warranty",
      title: "Warranty & Replacement",
      lead: "Mulverse Store does not offer a blanket store-wide warranty; warranty or replacement coverage applies strictly where explicitly confirmed for a specific offer.",
      sections: [
        {
          title: "Confirmed Offer Scope",
          body: "Warranty or replacement terms apply solely to completed orders for commercially confirmed offers, strictly within the duration and scope stated on that specific plan at order confirmation.",
        },
        {
          title: "Reference & Unconfirmed Listings",
          body: "Plans shown as reference or pending confirmation do not carry an active warranty or replacement guarantee until commercially approved prior to transfer.",
        },
        {
          title: "Requesting a Review",
          body: "If an issue occurs within an eligible confirmed warranty period, contact Mulverse Order Desk on WhatsApp (+967773871345) with:",
          points: [
            "Your order reference (MV-XXXXXX) and verified transfer receipt.",
            "The product, plan, and target activation account.",
            "A brief description or screenshot of the issue for team review.",
          ],
        },
        {
          title: "Scope Limits",
          body: "Each review is assessed against the confirmed plan terms and technical verification without implied guarantees beyond what was explicitly confirmed at checkout.",
        },
      ],
    };
  }

  return {
    slug: "how-to-order",
    href: "/how-to-order",
    eyebrow: "Mulverse Store · Order Guide",
    title: "How to Order",
    lead: "Four straightforward steps to review a plan, prepare your local wallet transfer, and send your request via WhatsApp.",
    sections: [
      {
        title: "1. Choose a Product & Plan",
        body: "Browse the catalog to select an app and plan, and check whether its commercial pricing and stock are confirmed or listed as reference/out of stock.",
      },
      {
        title: "2. Review Quantity & Wallet in Order Desk",
        body: "Set your quantity and select a local wallet (Jaib Wallet: 773871345 or Jawali Wallet: 773871345). If pricing is unconfirmed or stock is out, use Inquiry & Support before transferring.",
      },
      {
        title: "3. Transfer & Preview Receipt Locally",
        body: "For confirmed orders, complete the transfer in your wallet app, then select your receipt image in Order Desk to preview and check clarity locally.",
      },
      {
        title: "4. Send via WhatsApp & Attach Receipt Manually",
        body: "Use Send Order on WhatsApp (or Web Share on supported devices) and attach the receipt image manually in chat with your order reference. Fulfillment begins only after team verification.",
      },
    ],
  };
}
