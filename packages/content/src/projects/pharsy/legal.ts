import type { ProjectLegalDocumentSet } from "../types";

export const pharsyLegal: ProjectLegalDocumentSet = {
  effectiveDate: "2026-12-27",
  version: "v1.0",
  terms: {
    en: {
      eyebrow: "Pharsy",
      title: "Terms of Service",
      lead: "These terms govern the use of the Pharsy modular ERP platform for inventory, sales, purchasing, and accounting.",
      markdown: `## 1. Scope & License

Pharsy provides multi-branch inventory control, batch and expiry tracking, sales/purchasing workflows, and connected accounting ledgers.

Mulverse grants the enterprise a non-exclusive, non-transferable license within contracted branches and user seats.

## 2. Financial & Regulatory Responsibility

The enterprise is solely responsible for accounting policies, tax/VAT calculations, statutory reporting, and compliance with pharmaceutical or commercial inventory regulations including batch expiry monitoring.

## 3. Data Integrity & Backups

Enterprises must enforce branch-level **RBAC** permissions, safeguard credentials, and maintain verified backups. Mulverse is not liable for losses from internal misuse or unbacked-up local deployments.

## 4. Prohibited Use

Users may not falsify ledger entries, bypass permission guards, or reverse-engineer the ERP platform.

## 5. Liability & Termination

Mulverse's aggregate liability is capped at subscription fees paid in the preceding 12 months, excluding indirect or consequential business losses.`,
    },
    ar: {
      eyebrow: "Pharsy",
      title: "شروط الاستخدام",
      lead: "تنظم هذه الشروط استخدام نظام Pharsy السحابي والمحلي لتخطيط موارد المؤسسات والمخزون والمحاسبة.",
      markdown: `## 1. النطاق والترخيص

يوفر Pharsy إدارة المخزون متعدد الفروع، وتتبع التشغيلات وتواريخ الصلاحية، والمشتريات والمبيعات، والدفاتر المحاسبية المترابطة.

تمنح مالفيرس المؤسسة ترخيصاً غير حصري وغير قابل للتحويل وفق الفروع والمقاعد المتعاقد عليها.

## 2. المسؤولية المالية والتنظيمية

تتحمل المؤسسة وحدها مسؤولية السياسات المحاسبية، واحتساب الضرائب، والتقارير النظامية، والالتزام بلوائح المخزون الدوائي أو التجاري ومتابعة تواريخ الصلاحية.

## 3. سلامة البيانات والنسخ الاحتياطي

تلتزم المؤسسة بتفعيل صلاحيات الفروع (**RBAC**) وحماية بيانات الدخول والاحتفاظ بنسخ احتياطية موثوقة، ولا تتحمل مالفيرس مسؤولية الخسائر الناتجة عن سوء الاستخدام الداخلي.

## 4. الاستخدام المحظور

يُحظر التلاعب بالقيود المحاسبية أو تجاوز ضوابط الصلاحيات أو إجراء هندسة عكسية للنظام.

## 5. حدود المسؤولية والإنهاء

تُحدَّد المسؤولية الإجمالية لمالفيرس بقيمة رسوم الاشتراك المدفوعة خلال الاثني عشر شهراً السابقة، دون مسؤولية عن الخسائر التجارية التبعية.`,
    },
  },
  privacy: {
    en: {
      eyebrow: "Pharsy",
      title: "Privacy Policy",
      lead: "This policy explains how Pharsy safeguards enterprise inventory, branch, and financial data.",
      markdown: `## 1. Enterprise Data Ownership

All inventory catalogs, supplier/customer records, invoices, and accounting ledgers remain the exclusive property of the operating enterprise.

## 2. Operational Data Processed

- **Inventory & Branch Data:** stock levels, barcode scans, batch numbers, expiry dates, and inter-branch transfers.
- **Commercial & Audit Data:** purchase orders, sales invoices, ledger entries, and staff permission logs.

## 3. Security & Isolation

Branch contexts are logically isolated with role-based access controls and encrypted transport.

## 4. User Rights & Contact

Direct employee or customer data requests to your enterprise administrator, or contact [hello@mulverse.com](mailto:hello@mulverse.com).`,
    },
    ar: {
      eyebrow: "Pharsy",
      title: "سياسة الخصوصية",
      lead: "توضح هذه السياسة كيف يحمي Pharsy بيانات المخزون والفروع والسجلات المالية للمؤسسات.",
      markdown: `## 1. ملكية بيانات المؤسسة

تبقى جميع كتالوجات الأصناف وسجلات الموردين والعملاء والفواتير والقيود المحاسبية ملكاً حصرياً للمؤسسة المشغّلة.

## 2. البيانات التشغيلية المعالجة

- **بيانات المخزون والفروع:** الكميات، مسح الباركود، أرقام التشغيلات، تواريخ الانتهاء، والتحويلات بين الفروع.
- **البيانات التجارية والتدقيق:** أوامر الشراء، فواتير المبيعات، القيود المالية، وسجلات صلاحيات الموظفين.

## 3. الأمان والعزل

تُعزل سياقات الفروع منطقياً عبر ضوابط الصلاحيات والتشفير أثناء النقل.

## 4. حقوق المستخدمين والتواصل

تُوجَّه طلبات الموظفين والعملاء إلى مسؤول المؤسسة، واستفسارات المنصة عبر [hello@mulverse.com](mailto:hello@mulverse.com).`,
    },
  },
};
