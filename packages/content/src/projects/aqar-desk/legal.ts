import type { ProjectLegalDocumentSet } from "../types";

export const aqarDeskLegal: ProjectLegalDocumentSet = {
  effectiveDate: "2026-12-27",
  version: "v1.0",
  terms: {
    en: {
      eyebrow: "AqarDesk",
      title: "Terms of Service",
      lead: "These terms govern the use of AqarDesk property discovery and real-estate agency operations software.",
      sections: [
        {
          heading: "1. Scope & License",
          paragraphs: [
            "AqarDesk provides a public property discovery storefront and an internal workspace for managing properties, units, owners, tenants, contracts, and payments.",
            "Mulverse grants the subscribing agency a non-exclusive license for authorized brokers and staff across Web, Desktop, and Mobile.",
          ],
        },
        {
          heading: "2. Local Databases & Backups",
          paragraphs: [
            "In offline-ready local or office-hosted setups, property, tenant, and contract databases reside on infrastructure managed by the agency.",
            "The agency is solely responsible for maintaining regular encrypted backups and protecting local devices; Mulverse is not liable for data loss caused by hardware failure or disabled backups.",
          ],
        },
        {
          heading: "3. Listings & Contract Compliance",
          paragraphs: [
            "Agencies and brokers are solely responsible for verifying property ownership, listing accuracy, pricing, and legal enforceability of lease or sale contracts under local real-estate laws.",
          ],
        },
        {
          heading: "4. Roles & Access Governance",
          paragraphs: [
            "Administrators must manage staff permissions (RBAC), secure credentials, and review audit logs for all media and contract edits.",
          ],
        },
        {
          heading: "5. Liability & Termination",
          paragraphs: [
            "Mulverse is not a party to real-estate transactions between owners, brokers, and tenants. Liability is limited to fees paid in the preceding 12 months.",
          ],
        },
      ],
    },
    ar: {
      eyebrow: "AqarDesk",
      title: "شروط الاستخدام",
      lead: "تنظم هذه الشروط استخدام منصة AqarDesk لعرض العقارات وإدارة المكاتب العقارية.",
      sections: [
        {
          heading: "1. النطاق والترخيص",
          paragraphs: [
            "يجمع AqarDesk بين واجهة استكشاف العقارات ونظام إدارة المكتب العقاري للعقارات والوحدات والملاك والمستأجرين والعقود والمدفوعات.",
            "تمنح مالفيرس المكتب العقاري المشترك ترخيصاً غير حصري لموظفيه والوسطاء المعتمدين عبر الويب وسطح المكتب والجوال.",
          ],
        },
        {
          heading: "2. قواعد البيانات المحلية والنسخ الاحتياطي",
          paragraphs: [
            "في أنماط التشغيل المحلي أو الاستضافة الخاصة بالمكتب، تُحفظ سجلات العقارات والمستأجرين والعقود ضمن بنية المكتب نفسه.",
            "يتحمل المكتب وحده مسؤولية إجراء نسخ احتياطي مشفر ومنتظم وحماية أجهزته، ولا تتحمل مالفيرس مسؤولية فقدان البيانات بسبب الأعطال أو إهمال النسخ الاحتياطي.",
          ],
        },
        {
          heading: "3. الإعلانات العقارية والالتزام القانوني",
          paragraphs: [
            "يتحمل المكتب والوسيط وحدهما مسؤولية التحقق من ملكية العقار، ودقة المواصفات والأسعار، وصحة عقود الإيجار والبيع وفق القوانين العقارية المحلية.",
          ],
        },
        {
          heading: "4. الصلاحيات ومكتبة الوسائط",
          paragraphs: [
            "يلتزم مسؤولو المكتب بإدارة صلاحيات الفريق (RBAC)، وتأمين الحسابات، ومراجعة سجلات التدقيق لتعديلات العقود والوسائط.",
          ],
        },
        {
          heading: "5. حدود المسؤولية والإنهاء",
          paragraphs: [
            "لا تُعد مالفيرس طرفاً في أي تعامل عقاري بين الملاك والوسطاء والمستأجرين، وتقتصر المسؤولية على الرسوم المدفوعة عن الاثني عشر شهراً السابقة.",
          ],
        },
      ],
    },
  },
  privacy: {
    en: {
      eyebrow: "AqarDesk",
      title: "Privacy Policy",
      lead: "This policy describes how AqarDesk handles agency, owner, tenant, and property media data.",
      sections: [
        {
          heading: "1. Data Controller",
          paragraphs: [
            "The operating real-estate agency acts as the Data Controller for all owner, tenant, contract, and payment records entered into AqarDesk.",
          ],
        },
        {
          heading: "2. Data Processed",
          bullets: [
            "Property & Media Records: unit specifications, floorplans, photos, and public listing details.",
            "Client & Staff Records: owner and tenant contact details, contract terms, payment logs, and staff RBAC audit trails.",
          ],
        },
        {
          heading: "3. Storage & Security",
          paragraphs: [
            "Access is restricted by role-based permissions, and agencies deploying local sync remain responsible for securing office networks and backups.",
          ],
        },
        {
          heading: "4. User Rights & Contact",
          paragraphs: [
            "Tenants and owners should direct record requests to their managing agency, or contact hello@mulverse.com for platform inquiries.",
          ],
        },
      ],
    },
    ar: {
      eyebrow: "AqarDesk",
      title: "سياسة الخصوصية",
      lead: "توضح هذه السياسة كيفية تعامل AqarDesk مع بيانات المكاتب العقارية والملاك والمستأجرين والوسائط.",
      sections: [
        {
          heading: "1. المتحكم بالبيانات",
          paragraphs: [
            "يُعد المكتب العقاري المشغّل هو المتحكم بالبيانات (Data Controller) لجميع سجلات الملاك والمستأجرين والعقود والمدفوعات المدخلة في المنصة.",
          ],
        },
        {
          heading: "2. البيانات المعالجة",
          bullets: [
            "بيانات العقارات والوسائط: مواصفات الوحدات، المخططات، الصور، وتفاصيل القوائم المنشورة.",
            "بيانات العملاء والموظفين: معلومات التواصل للملاك والمستأجرين، بنود العقود، سجلات الدفع، وسجلات صلاحيات الموظفين.",
          ],
        },
        {
          heading: "3. التخزين والأمان",
          paragraphs: [
            "يخضع الوصول لصلاحيات الأدوار، وتظل المكاتب التي تعتمد التشغيل المحلي مسؤولة عن تأمين شبكاتها ونسخها الاحتياطية.",
          ],
        },
        {
          heading: "4. حقوق المستخدمين والتواصل",
          paragraphs: [
            "تُوجَّه طلبات الملاك والمستأجرين إلى المكتب العقاري المعني، واستفسارات المنصة إلى hello@mulverse.com.",
          ],
        },
      ],
    },
  },
};
