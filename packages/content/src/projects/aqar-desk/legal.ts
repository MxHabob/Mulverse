import type { ProjectLegalDocumentSet } from "../types";

export const aqarDeskLegal: ProjectLegalDocumentSet = {
  effectiveDate: "2026-12-27",
  version: "v1.0",
  terms: {
    en: {
      eyebrow: "AqarDesk",
      title: "Terms of Service",
      lead: "These terms govern the use of AqarDesk property discovery and real-estate agency operations software.",
      markdown: `## 1. Scope & License

AqarDesk provides a public property discovery storefront and an internal workspace for managing properties, units, owners, tenants, contracts, and payments.

Mulverse grants the subscribing agency a non-exclusive license for authorized brokers and staff across Web, Desktop, and Mobile.

## 2. Local Databases & Backups

In offline-ready local or office-hosted setups, property, tenant, and contract databases reside on infrastructure managed by the agency.

The agency is solely responsible for maintaining regular encrypted backups and protecting local devices; Mulverse is not liable for data loss caused by hardware failure or disabled backups.

## 3. Listings & Contract Compliance

Agencies and brokers are solely responsible for verifying property ownership, listing accuracy, pricing, and legal enforceability of lease or sale contracts under local real-estate laws.

## 4. Roles & Access Governance

Administrators must manage staff permissions (**RBAC**), secure credentials, and review audit logs for all media and contract edits.

## 5. Liability & Termination

Mulverse is not a party to real-estate transactions between owners, brokers, and tenants. Liability is limited to fees paid in the preceding 12 months.`,
    },
    ar: {
      eyebrow: "AqarDesk",
      title: "شروط الاستخدام",
      lead: "تنظم هذه الشروط استخدام منصة AqarDesk لعرض العقارات وإدارة المكاتب العقارية.",
      markdown: `## 1. النطاق والترخيص

يجمع AqarDesk بين واجهة استكشاف العقارات ونظام إدارة المكتب العقاري للعقارات والوحدات والملاك والمستأجرين والعقود والمدفوعات.

تمنح مالفيرس المكتب العقاري المشترك ترخيصاً غير حصري لموظفيه والوسطاء المعتمدين عبر الويب وسطح المكتب والجوال.

## 2. قواعد البيانات المحلية والنسخ الاحتياطي

في أنماط التشغيل المحلي أو الاستضافة الخاصة بالمكتب، تُحفظ سجلات العقارات والمستأجرين والعقود ضمن بنية المكتب نفسه.

يتحمل المكتب وحده مسؤولية إجراء نسخ احتياطي مشفر ومنتظم وحماية أجهزته، ولا تتحمل مالفيرس مسؤولية فقدان البيانات بسبب الأعطال أو إهمال النسخ الاحتياطي.

## 3. الإعلانات العقارية والالتزام القانوني

يتحمل المكتب والوسيط وحدهما مسؤولية التحقق من ملكية العقار، ودقة المواصفات والأسعار، وصحة عقود الإيجار والبيع وفق القوانين العقارية المحلية.

## 4. الصلاحيات ومكتبة الوسائط

يلتزم مسؤولو المكتب بإدارة صلاحيات الفريق (**RBAC**)، وتأمين الحسابات، ومراجعة سجلات التدقيق لتعديلات العقود والوسائط.

## 5. حدود المسؤولية والإنهاء

لا تُعد مالفيرس طرفاً في أي تعامل عقاري بين الملاك والوسطاء والمستأجرين، وتقتصر المسؤولية على الرسوم المدفوعة عن الاثني عشر شهراً السابقة.`,
    },
  },
  privacy: {
    en: {
      eyebrow: "AqarDesk",
      title: "Privacy Policy",
      lead: "This policy describes how AqarDesk handles agency, owner, tenant, and property media data.",
      markdown: `## 1. Data Controller

The operating real-estate agency acts as the **Data Controller** for all owner, tenant, contract, and payment records entered into AqarDesk.

## 2. Data Processed

- **Property & Media Records:** unit specifications, floorplans, photos, and public listing details.
- **Client & Staff Records:** owner and tenant contact details, contract terms, payment logs, and staff RBAC audit trails.

## 3. Storage & Security

Access is restricted by role-based permissions, and agencies deploying local sync remain responsible for securing office networks and backups.

## 4. User Rights & Contact

Tenants and owners should direct record requests to their managing agency, or contact [hello@mulverse.com](mailto:hello@mulverse.com) for platform inquiries.`,
    },
    ar: {
      eyebrow: "AqarDesk",
      title: "سياسة الخصوصية",
      lead: "توضح هذه السياسة كيفية تعامل AqarDesk مع بيانات المكاتب العقارية والملاك والمستأجرين والوسائط.",
      markdown: `## 1. المتحكم بالبيانات

يُعد المكتب العقاري المشغّل هو **المتحكم بالبيانات (Data Controller)** لجميع سجلات الملاك والمستأجرين والعقود والمدفوعات المدخلة في المنصة.

## 2. البيانات المعالجة

- **بيانات العقارات والوسائط:** مواصفات الوحدات، المخططات، الصور، وتفاصيل القوائم المنشورة.
- **بيانات العملاء والموظفين:** معلومات التواصل للملاك والمستأجرين، بنود العقود، سجلات الدفع، وسجلات صلاحيات الموظفين.

## 3. التخزين والأمان

يخضع الوصول لصلاحيات الأدوار، وتظل المكاتب التي تعتمد التشغيل المحلي مسؤولة عن تأمين شبكاتها ونسخها الاحتياطية.

## 4. حقوق المستخدمين والتواصل

تُوجَّه طلبات الملاك والمستأجرين إلى المكتب العقاري المعني، واستفسارات المنصة إلى [hello@mulverse.com](mailto:hello@mulverse.com).`,
    },
  },
};
