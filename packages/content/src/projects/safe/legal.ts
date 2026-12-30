import type { ProjectLegalDocumentSet } from "../types";

export const safeLegal: ProjectLegalDocumentSet = {
  effectiveDate: "2026-12-30",
  version: "v1.0",
  terms: {
    en: {
      eyebrow: "Mulverse Safe",
      title: "Terms of Service",
      lead: "These terms govern the use of Mulverse Safe (Enterprise Defense Server, Desktop Agent, Web Dashboard, Mobile Shield, and Mulverse Pass) provided by Mulverse.",
      markdown: `## 1. Scope & Licensing

Mulverse Safe is a unified cybersecurity platform engineered for both organizations (endpoint defense, Zeek network inspection, packet capture, incident response, and policy enforcement) and individuals (Zero-Knowledge password vault, 2FA authenticator, Digital Legacy, and scam/phishing/QR protection).

Mulverse grants you or your organization a non-exclusive, non-transferable license to use Mulverse Safe within the applicable plan, modules, and device entitlements. All intellectual property rights in the software, signed rule bundles, and source code remain exclusively with Mulverse.

## 2. Zero-Knowledge Vault & Digital Legacy

Mulverse Pass and Digital Legacy follow a **Zero-Knowledge** architecture: credentials, secret notes, TOTP seeds, and Digital Legacy recovery shares are encrypted locally on your device before optional cloud synchronization.

- Mulverse cannot view, recover, or reset your master vault encryption keys or lost Shamir Digital Legacy shares.
- You are solely responsible for safeguarding your device biometrics, recovery codes, and printed emergency QR cards.
- When configuring Digital Legacy, you are solely responsible for choosing trusted guardians and revoking or rotating shares if a relationship changes.

## 3. Security Inspection & Limitations

Mobile Shield (scam message analysis, link inspection, and QR verification) and Enterprise Defense (Zeek/PCAP telemetry and automated response) are assistive security controls designed to reduce risk. No automated security product guarantees 100% detection of all threats or zero false positives.

## 4. Prohibited Use

You must not misuse Mulverse Safe or deploy its network inspection, packet capture, or endpoint defense capabilities against networks or devices you do not own or lack explicit authorization to monitor. Reverse-engineering, bypassing license/entitlement enforcement, or tampering with signed rule verification is strictly prohibited.

## 5. Liability & Contact

To the maximum extent permitted by law, Mulverse's aggregate liability shall not exceed the subscription or license fees paid in the preceding 12 months, and Mulverse shall not be liable for indirect, consequential, or data-loss damages.

For licensing or legal inquiries, contact [mulverseco@gmail.com](mailto:mulverseco@gmail.com) or [hello@mulverse.com](mailto:hello@mulverse.com).`,
    },
    ar: {
      eyebrow: "Mulverse Safe",
      title: "شروط الاستخدام",
      lead: "تنظم هذه الشروط استخدام منصة Mulverse Safe للأمن السيبراني (خادم الدفاع المؤسسي، تطبيق سطح المكتب، واجهة الويب، تطبيق الجوال، ومالفيرس باس) المقدّمة من مالفيرس.",
      markdown: `## 1. النطاق والترخيص

صُمّمت منصة **Mulverse Safe** لحماية المؤسسات (الدفاع عن نقاط النهاية، فحص الشبكة عبر Zeek، التقاط الحزم، والاستجابة للحوادث) والأفراد (خزنة كلمات المرور عديمة المعرفة، المصادقة الثنائية 2FA، الوصاية الرقمية، وفحص الرسائل والروابط ورموز QR).

تمنحك مالفيرس أو تمنح مؤسستك ترخيصاً غير حصري وغير قابل للتحويل لاستخدام المنصة ضمن الخطة والوحدات والأجهزة المرخصة، وتبقى جميع حقوق الملكية الفكرية للبرمجيات وقواعد الحماية الموقّعة والشيفرة مملوكة بالكامل لمالفيرس.

## 2. الخزنة عديمة المعرفة والوصاية الرقمية

تعمل خزنة **مالفيرس باس** ونظام **الوصاية الرقمية** ببنية **Zero-Knowledge**؛ حيث تُشفّر كلمات المرور والملاحظات السرية ومفاتيح المصادقة وحصص الوصاية محلياً على جهازك قبل أي مزامنة سحابية اختيارية.

- لا تستطيع مالفيرس الاطلاع على مفاتيح التشفير الرئيسية أو استعادتها أو فك تشفير بياناتك عند فقدانها.
- تتحمل وحدك مسؤولية حماية جهازك ورموز الاسترداد وبطاقات الطوارئ الورقية.
- عند تفعيل الوصاية الرقمية، تقع عليك وحدك مسؤولية اختيار الأوصياء الموثوقين وإلغاء الحصص أو تدويرها عند تغيّر الظروف.

## 3. الفحص الأمني وحدوده

تُعد أدوات درع الجوال (تحليل رسائل الاحتيال، فحص الروابط، ومسح رموز QR) وأدوات الدفاع المؤسسي وسائل حماية مساعدة لتقليل المخاطر، ولا يضمن أي نظام أمني كشفاً بنسبة 100% لجميع التهديدات المستجدة أو خلوه التام من التنبيهات غير المقصودة.

## 4. الاستخدام المحظور

يُحظر استخدام قدرات فحص الشبكة أو التقاط الحزم أو مراقبة الأجهزة على أي شبكة أو جهاز لا تملكه أو لا تملك تفويضاً قانونياً صريحاً بمراقبته، كما يُحظر تعطيل التحقق من التراخيص أو التلاعب بتوقيعات قواعد الحماية أو إجراء هندسة عكسية للبرمجيات.

## 5. حدود المسؤولية والتواصل

بأقصى حد يسمح به القانون، لا تتجاوز المسؤولية الإجمالية لمالفيرس قيمة رسوم الاشتراك أو الترخيص المدفوعة خلال الاثني عشر شهراً السابقة للواقعة، دون أي مسؤولية عن الأضرار غير المباشرة أو فقدان البيانات.

للاستفسارات القانونية أو التراخيص: [mulverseco@gmail.com](mailto:mulverseco@gmail.com) أو [hello@mulverse.com](mailto:hello@mulverse.com).`,
    },
  },
  privacy: {
    en: {
      eyebrow: "Mulverse Safe",
      title: "Privacy Policy",
      lead: "This Privacy Policy explains how Mulverse Safe protects your privacy through local-first inspection and Zero-Knowledge encryption.",
      markdown: `## 1. Local-First & Zero-Knowledge Principles

Mulverse Safe is designed to minimize data exposure:

- **Vault & Passwords**: Stored locally in encrypted storage (**SQLCipher / SecureStore**). Cloud sync transmits only ciphertext and nonces encrypted on your device.
- **Digital Legacy**: Uses **2-of-3 Shamir Secret Sharing** and local key wrapping; Mulverse servers never possess your plaintext vault key.
- **On-Device Shield**: Message, link, and QR checks run locally first using signed Ed25519 rule bundles. Cloud-assisted risk enrichment is performed only when you submit content for inspection.

## 2. Account & Telemetry Data

When you sign in, we process only the minimum account metadata required for authentication (such as your email address, organization membership, session identifiers, and active device entitlements). Enterprise deployments retain Zeek/PCAP telemetry within the organization's controlled environment.

## 3. Data Retention & Deletion

You may use core local features without creating an account. Authenticated users may revoke Digital Legacy plans, clear synced vault data, or request account deletion at any time.

## 4. Contact

For privacy requests or questions, contact [mulverseco@gmail.com](mailto:mulverseco@gmail.com) or [hello@mulverse.com](mailto:hello@mulverse.com).`,
    },
    ar: {
      eyebrow: "Mulverse Safe",
      title: "سياسة الخصوصية",
      lead: "توضح سياسة الخصوصية هذه كيف تحمي منصة Mulverse Safe خصوصيتك عبر المعالجة المحلية والتشفير عديم المعرفة.",
      markdown: `## 1. مبادئ المعالجة المحلية والتشفير عديم المعرفة

صُمّمت **Mulverse Safe** لتقليل انكشاف بياناتك إلى الحد الأدنى:

- **الخزنة وكلمات المرور**: تُحفظ محلياً في تخزين مشفر (**SQLCipher / SecureStore**)، وعند تفعيل المزامنة السحابية لا يُرسل إلى الخادم إلا النص المشفّر فقط.
- **الوصاية الرقمية**: تعتمد على تقسيم المفتاح (**Shamir 2-of-3**) والتغليف المحلي؛ ولا يملك الخادم أبداً مفتاح فك تشفير خزنتك.
- **الفحص المحلي أولاً**: يعمل فحص الرسائل والروابط ورموز QR محلياً على جهازك أولاً عبر قواعد حماية موقّعة بـ Ed25519، ولا يُرسل محتوى للتحليل السحابي إلا عند طلبك الفحص.

## 2. بيانات الحساب والتشغيل

عند تسجيل الدخول، نعالج فقط الحد الأدنى من البيانات اللازمة للمصادقة وإدارة الجلسات والتراخيص (مثل البريد الإلكتروني ومعرّف المنظمة والجلسة). وفي بيئات المؤسسات، تبقى سجلات Zeek وحزم الشبكة ضمن البنية الخاضعة لتحكم المؤسسة.

## 3. الاحتفاظ بالبيانات والحذف

يمكنك استخدام الميزات المحلية الأساسية دون تسجيل دخول، كما يمكنك في أي وقت إلغاء خطة الوصاية الرقمية أو حذف بيانات الخزنة المتزامنة أو طلب حذف الحساب.

## 4. التواصل

لطلبات الخصوصية أو الاستفسارات: [mulverseco@gmail.com](mailto:mulverseco@gmail.com) أو [hello@mulverse.com](mailto:hello@mulverse.com).`,
    },
  },
};
