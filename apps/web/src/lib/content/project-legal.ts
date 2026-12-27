import type { ProjectContent, ProjectId } from "@mulverse/content/projects";
import { mulverse } from "@mulverse/content/company";

export type ProjectLegalKind = "terms" | "privacy";

export type ProjectLegalSection = {
  heading: string;
  paragraphs?: readonly string[];
  bullets?: readonly string[];
};

export type ProjectLegalDocument = {
  kind: ProjectLegalKind;
  title: string;
  eyebrow: string;
  effectiveDate: string;
  lead: string;
  sections: readonly ProjectLegalSection[];
};

type LocalizedLegalPair = {
  ar: Omit<ProjectLegalDocument, "kind">;
  en: Omit<ProjectLegalDocument, "kind">;
};

const ORBIS_LEGAL: Record<ProjectLegalKind, LocalizedLegalPair> = {
  terms: {
    ar: {
      eyebrow: "Orbis · الشروط والأحكام",
      title: "شروط الاستخدام لنظام Orbis",
      effectiveDate: "2026-12-27",
      lead: "تنظم هذه الشروط استخدام منظومة Orbis لإدارة المؤسسات التعليمية (خادم Orbis، تطبيق سطح المكتب، واجهة الويب، وتطبيق الجوال) المقدّمة من مالفيرس.",
      sections: [
        {
          heading: "1. نطاق الاستخدام والجهات المستفيدة",
          paragraphs: [
            "صُمّم نظام Orbis للعمل داخل المؤسسات التعليمية والأكاديمية مثل الجامعات، شبكات المدارس، المعاهد المهنية، والأكاديميات (ذات المقر الواحد أو الفروع المتعددة)، ويشمل حسابات الإدارة والكادر التعليمي والمالي والطلاب وأولياء الأمور.",
            "يخضع تشغيل المنظومة على الخوادم الخاصة بالمؤسسة أو أجهزتها المحلية لترخيص سارٍ صادر عن مالفيرس، ويلتزم المستخدمون والمؤسسة بحدود الترخيص والوحدات المفعّلة.",
          ],
        },
        {
          heading: "2. قواعد البيانات والنسخ الاحتياطي وإخلاء المسؤولية",
          paragraphs: [
            "يعمل Orbis ببنية محلية وسيادة كاملة على البيانات (On-Premise / Local-First)؛ حيث تُحفظ قواعد البيانات (SQLite في الوضع المحلي على سطح المكتب، أو PostgreSQL على خوادم المؤسسة) بالكامل ضمن البنية التحتية الخاصة بالمؤسسة.",
            "يوفر تطبيق سطح المكتب آلية نسخ احتياطي تلقائي وجدولة دورية مع التحقق من سلامة الملفات، كما يتيح للمستخدم أو مسؤول النظام إمكانية تعطيل النسخ الاحتياطي التلقائي أو تعديل فتراته ومساره. وفي حال التشغيل عبر PostgreSQL تقع مسؤولية جدولة النسخ الاحتياطي لقاعدة البيانات وحفظها خارجياً على عاتق المؤسسة وفريقها التقني.",
          ],
          bullets: [
            "لا تتحمل مالفيرس أي مسؤولية قانونية أو مالية عن فقدان البيانات أو تلفها أو توقف العمل الناتج عن إهمال المؤسسة أو تقصيرها، بما في ذلك إيقاف النسخ الاحتياطي التلقائي أو حذف ملفات قواعد البيانات أو أعطال الأقراص الصلبة والخوادم.",
            "المؤسسة مسؤولة وحدها عن الاحتفاظ بنسخ احتياطية خارجية مشفرة ومفحوصة بشكل دوري قبل إجراء أي تحديثات أو عمليات استعادة.",
          ],
        },
        {
          heading: "3. الاستخدام غير المناسب والمحظورات",
          paragraphs: [
            "يُحظر تماماً استخدام Orbis أو أي من مكوناته في أي نشاط غير قانوني أو يضر بسلامة البيانات الأكاديمية أو المالية:",
          ],
          bullets: [
            "التلاعب بسجلات الدرجات أو الاختبارات أو أرقام الجلوس والأرقام السرية أو القيود المحاسبية المزدوجة والإيصالات المالية.",
            "محاولة تعطيل أو تجاوز نظام التحقق من التراخيص والصلاحيات، أو فك تجميع الشيفرة أو إعادة توزيعها دون إذن كتابي.",
            "استغلال الوصول عبر الشبكة المحلية أو واجهات البرمجة لتنفيذ وصول غير مصرح به أو استخراج بيانات خارج نطاق الصلاحيات الممنوحة.",
            "تتحمل المؤسسة وحدها مسؤولية إدارة حسابات موظفيها وصلاحياتهم (RBAC) وتبعات أي إساءة استخدام داخلية.",
          ],
        },
        {
          heading: "4. التوافر والتعديلات والتواصل",
          paragraphs: [
            "تُوفَّر التحديثات والإصلاحات وفق اتفاقية الترخيص المعتمدة مع المؤسسة، وتحتفظ مالفيرس بحق تحديث هذه الشروط عند إضافة خدمات جديدة. لأي استفسارات تتعلق بالترخيص أو الشروط يمكن التواصل عبر mulverseco@gmail.com أو hello@mulverse.com.",
          ],
        },
      ],
    },
    en: {
      eyebrow: "Orbis · Legal Terms",
      title: "Orbis Terms of Service",
      effectiveDate: "2026-12-27",
      lead: "These terms govern the use of the Orbis educational management ecosystem (server, desktop, web, and mobile applications) provided by Mulverse.",
      sections: [
        {
          heading: "1. Scope & Eligible Institutions",
          paragraphs: [
            "Orbis is built for educational institutions including universities, school networks, vocational institutes, and academies operating single or multi-campus environments, serving administrators, academic/finance staff, students, and guardians.",
            "Deployment on institutional servers or local desktops requires an active license from Mulverse, and all usage must remain within licensed entitlements and modules.",
          ],
        },
        {
          heading: "2. Databases, Backups & Limitation of Liability",
          paragraphs: [
            "Orbis follows an on-premise, local-first architecture: databases (SQLite for local desktop mode or PostgreSQL for institutional servers) reside entirely on infrastructure owned and controlled by the institution.",
            "Orbis Desktop includes an automated backup scheduler with integrity verification, which administrators or users may disable or reconfigure at their discretion. In PostgreSQL deployments, database backups remain the sole responsibility of the institution's deployment and operations team.",
          ],
          bullets: [
            "Mulverse accepts no liability for data loss, corruption, or downtime resulting from institutional negligence, including disabling automatic backups, deleting database files, hardware/storage failure, or server and network misconfiguration.",
            "The institution is solely responsible for maintaining tested, off-site backups before upgrades, migrations, or restore operations.",
          ],
        },
        {
          heading: "3. Prohibited & Improper Use",
          paragraphs: [
            "Users and institutions must not misuse Orbis or compromise the integrity of academic or financial records:",
          ],
          bullets: [
            "Tampering with grades, examination seating or secret numbers, double-entry ledger records, or financial receipts.",
            "Bypassing or tampering with licensing/entitlement enforcement, reverse-engineering, or unauthorized redistribution.",
            "Exploiting local network discovery or APIs for unauthorized access or data extraction outside granted permissions.",
            "The institution is solely responsible for governing staff roles, access permissions, and internal misuse.",
          ],
        },
        {
          heading: "4. Updates & Contact",
          paragraphs: [
            "Updates and support are governed by the institution's licensing agreement with Mulverse. For licensing or legal inquiries, contact mulverseco@gmail.com or hello@mulverse.com.",
          ],
        },
      ],
    },
  },
  privacy: {
    ar: {
      eyebrow: "Orbis · الخصوصية والبيانات",
      title: "سياسة الخصوصية لنظام Orbis",
      effectiveDate: "2026-12-27",
      lead: "توضح هذه السياسة كيفية تعامل منظومة Orbis وتطبيق الجوال وتطبيق سطح المكتب مع بيانات المؤسسات التعليمية ومستخدميها.",
      sections: [
        {
          heading: "1. سيادة البيانات والتخزين المحلي",
          paragraphs: [
            "يعتمد Orbis على نموذج السيادة الكاملة على البيانات (On-Premise / Local-First)؛ حيث تُخزَّن جميع السجلات الأكاديمية والمالية وبيانات الطلاب وأولياء الأمور والموظفين على خادم المؤسسة أو جهازها المحلي فقط.",
            "لا تقوم مالفيرس بجمع أو بيع أو استضافة بيانات الطلاب أو السجلات المالية للمؤسسات على خوادم سحابية خارجية.",
          ],
        },
        {
          heading: "2. البيانات التي تعالجها المؤسسة عبر النظام",
          bullets: [
            "بيانات الهوية والحسابات: أسماء وبيانات الطلاب وأولياء الأمور والكادر الوظيفي وأدوارهم.",
            "السجلات الأكاديمية والامتحانية: الجداول، الحضور والغياب (بما في ذلك البصمة أو RFID أو الكاميرا إذا فعّلتها المؤسسة)، الدرجات، والوثائق والشهادات.",
            "البيانات المالية: الرسوم الدراسية، الأقساط، الخصومات، والإيصالات المحاسبية.",
            "الجلسات المباشرة: الصوت أو الفيديو في الفصول الافتراضية عند تفعيلها داخل المؤسسة.",
          ],
        },
        {
          heading: "3. أذونات تطبيق الجوال واستخدامها",
          paragraphs: [
            "يطلب تطبيق Orbis على الجوال أذونات محددة للعمل مع خادم المؤسسة ولا يستخدمها لأي أغراض إعلانية أو تتبع خارجي:",
          ],
          bullets: [
            "الكاميرا: لمسح رمز QR الخاص بخادم المؤسسة لربط التطبيق بها فقط.",
            "الميكروفون: للمشاركة الصوتية أثناء الحصص المباشرة فقط عند انضمام المستخدم.",
            "الشبكة المحلية (Local Network / Bonjour): لاكتشاف خادم Orbis داخل شبكة المؤسسة والاتصال به.",
            "التخزين الآمن على الجهاز (Secure Store): لحفظ رموز الجلسة وإعدادات الاتصال محلياً بأمان.",
          ],
        },
        {
          heading: "4. الاحتفاظ بالبيانات وحقوق المستخدمين",
          paragraphs: [
            "تُعد المؤسسة التعليمية هي المتحكم بالبيانات (Data Controller) والمسؤولة عن سياسات الحفظ والحذف والوصول لبيانات طلابها وموظفيها. للاستفسارات المتعلقة بسجلاتك الأكاديمية أو حسابك، يرجى التواصل مباشرة مع إدارة مؤسستك، وللاستفسارات التقنية أو القانونية الخاصة بالمنصة عبر hello@mulverse.com.",
          ],
        },
      ],
    },
    en: {
      eyebrow: "Orbis · Privacy & Data",
      title: "Orbis Privacy Policy",
      effectiveDate: "2026-12-27",
      lead: "This policy explains how the Orbis ecosystem (server, desktop, web, and mobile applications) handles institutional and user data.",
      sections: [
        {
          heading: "1. Data Sovereignty & On-Premise Storage",
          paragraphs: [
            "Orbis operates on an on-premise, local-first model: all student, guardian, staff, academic, attendance, document, and financial records are stored on the institution's own server or local device.",
            "Mulverse does not harvest, sell, or host institutional student or financial databases on external cloud servers.",
          ],
        },
        {
          heading: "2. Categories of Data Processed by Institutions",
          bullets: [
            "Identity & Account Records: profiles and role assignments for students, guardians, and staff.",
            "Academic & Assessment Records: schedules, attendance (including biometric/RFID/camera integrations when enabled by the institution), grades, and issued documents.",
            "Financial Records: tuition, installments, discounts, receipts, and ledger entries.",
            "Live Sessions: classroom audio/video streams when live classes are enabled by the institution.",
          ],
        },
        {
          heading: "3. Mobile App Permissions",
          paragraphs: [
            "The Orbis mobile app requests only the permissions required to connect and operate with your institution's server:",
          ],
          bullets: [
            "Camera: used strictly to scan your institution's QR code for server pairing.",
            "Microphone: used strictly during live classroom sessions when joined by the user.",
            "Local Network (Bonjour / LAN): used strictly to discover and connect to your institution's local Orbis server.",
            "Secure On-Device Storage: used strictly to store local session credentials securely on the device.",
          ],
        },
        {
          heading: "4. Retention & Contact",
          paragraphs: [
            "The deploying educational institution acts as the data controller responsible for retention, deletion, and access requests regarding its records. Direct record inquiries to your institution's administration, or product privacy inquiries to hello@mulverse.com.",
          ],
        },
      ],
    },
  },
};

function buildDefaultProjectLegal(
  project: ProjectContent,
  kind: ProjectLegalKind,
  locale: "ar" | "en",
): ProjectLegalDocument {
  const platformsLabel = project.platforms.join(" · ");
  if (kind === "terms") {
    return locale === "ar"
      ? {
          kind,
          eyebrow: `${project.title} · الشروط والأحكام`,
          title: `شروط الاستخدام — ${project.title}`,
          effectiveDate: "2026-12-27",
          lead: `تنظم هذه الشروط استخدام منتج ${project.title} (${platformsLabel}) المطوّر والمقدّم من ${mulverse.name}.`,
          sections: [
            {
              heading: "1. نطاق الترخيص والاستخدام المشروع",
              paragraphs: [
                `يُمنح المستخدم أو الجهة المرخّص لها حق استخدام ${project.title} وفق خطة الاستخدام أو عقد الترخيص المعتمد مع مالفيرس.`,
                "يُحظر استغلال النظام في أي أنشطة مخالفة للقانون، أو محاولة الوصول غير المصرح به إلى البيانات أو الواجهات البرمجية، أو إعادة توزيع البرمجية دون إذن كتابي.",
              ],
            },
            {
              heading: "2. مسؤولية المستخدم والنسخ الاحتياطي",
              paragraphs: [
                "يتحمل المستخدم أو الجهة المشغّلة مسؤولية حماية بيانات الدخول وصلاحيات الفريق، والاحتفاظ بنسخ احتياطية دورية لأي بيانات يتم تخزينها محلياً أو على خوادمهم الخاصة.",
                "لا تتحمل مالفيرس أي مسؤولية عن فقدان البيانات أو توقف الخدمة الناتج عن الإهمال أو سوء الاستخدام أو تعطيل آليات الحفظ والنسخ الاحتياطي.",
              ],
            },
            {
              heading: "3. التواصل",
              paragraphs: [
                "للاستفسارات المتعلقة بالترخيص أو شروط الاستخدام: hello@mulverse.com.",
              ],
            },
          ],
        }
      : {
          kind,
          eyebrow: `${project.title} · Legal Terms`,
          title: `${project.title} Terms of Service`,
          effectiveDate: "2026-12-27",
          lead: `These terms govern your use of ${project.title} (${platformsLabel}) developed and provided by ${mulverse.name}.`,
          sections: [
            {
              heading: "1. License Scope & Acceptable Use",
              paragraphs: [
                `Use of ${project.title} is subject to an active subscription or licensing agreement with Mulverse.`,
                "You may not use the software for unlawful purposes, attempt unauthorized access to APIs or data, or redistribute the software without written permission.",
              ],
            },
            {
              heading: "2. User Responsibility & Backups",
              paragraphs: [
                "Users and operating organizations are responsible for safeguarding credentials, managing team permissions, and maintaining regular backups for any locally hosted or self-managed data.",
                "Mulverse is not liable for data loss or service interruptions caused by negligence, misuse, or disabling backup safeguards.",
              ],
            },
            {
              heading: "3. Contact",
              paragraphs: [
                "For licensing or legal inquiries, contact hello@mulverse.com.",
              ],
            },
          ],
        };
  }

  return locale === "ar"
    ? {
        kind,
        eyebrow: `${project.title} · الخصوصية والبيانات`,
        title: `سياسة الخصوصية — ${project.title}`,
        effectiveDate: "2026-12-27",
        lead: `توضح هذه السياسة مبادئ الخصوصية وحماية البيانات في منتج ${project.title} (${platformsLabel}) من ${mulverse.name}.`,
        sections: [
          {
            heading: "1. جمع البيانات والغرض منها",
            paragraphs: [
              `يقتصر جمع ومعالجة البيانات في ${project.title} على ما يلزم لتشغيل الميزات الأساسية للخدمة وإدارة الجلسات والحسابات بأمان.`,
              "لا تقوم مالفيرس ببيع بيانات المستخدمين أو مشاركتها مع أطراف تسويقية خارجية.",
            ],
          },
          {
            heading: "2. الأمان وحقوق المستخدم",
            paragraphs: [
              "تُطبَّق ضوابط تشفير وصلاحيات وصول لحماية البيانات أثناء النقل والتخزين، ويمكن للمستخدمين التواصل لطلب الاستفسار أو التصحيح أو الحذف وفق الأنظمة المعمول بها.",
            ],
          },
          {
            heading: "3. التواصل",
            paragraphs: [
              "للاستفسارات المتعلقة بالخصوصية: hello@mulverse.com.",
            ],
          },
        ],
      }
    : {
        kind,
        eyebrow: `${project.title} · Privacy & Data`,
        title: `${project.title} Privacy Policy`,
        effectiveDate: "2026-12-27",
        lead: `This policy outlines how ${project.title} (${platformsLabel}) from ${mulverse.name} handles and protects user data.`,
        sections: [
          {
            heading: "1. Data Collection & Purpose",
            paragraphs: [
              `${project.title} processes only the data required to deliver its core capabilities, manage authenticated sessions, and maintain operational reliability.`,
              "Mulverse does not sell user data or share it with third-party advertisers.",
            ],
          },
          {
            heading: "2. Security & User Rights",
            paragraphs: [
              "Access controls and transport protections are applied to safeguard data, and users may request access, correction, or deletion where applicable.",
            ],
          },
          {
            heading: "3. Contact",
            paragraphs: ["For privacy inquiries, contact hello@mulverse.com."],
          },
        ],
      };
}

export function getProjectLegalDocument(
  project: ProjectContent,
  kind: ProjectLegalKind,
  locale: "ar" | "en",
): ProjectLegalDocument {
  if (project.id === "orbis") {
    return {
      kind,
      ...ORBIS_LEGAL[kind][locale],
    };
  }
  return buildDefaultProjectLegal(project, kind, locale);
}

export const PROJECT_LEGAL_SUPPORTED_IDS: readonly ProjectId[] = [
  "orbis",
  "authen",
  "aqar-desk",
  "pharsy",
  "safar",
  "painfx",
  "malak-box",
  "mlivent",
  "cac-bank",
];
