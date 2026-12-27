import type { ProjectLegalDocumentSet } from "../types";

export const orbisLegal: ProjectLegalDocumentSet = {
  effectiveDate: "2026-12-27",
  version: "v1.0",
  terms: {
    en: {
      eyebrow: "Orbis",
      title: "Terms of Service",
      lead: "These terms govern the use of the Orbis educational ecosystem (server, desktop, web, mobile, and DocForge) provided by Mulverse.",
      sections: [
        {
          heading: "1. Scope & Licensing",
          paragraphs: [
            "Orbis is built for educational and research institutions including universities, school networks, vocational institutes, and academies operating single or multi-campus environments, serving administrators, academic/finance staff, students, and guardians.",
            "Mulverse grants the institution a non-exclusive, non-transferable license to deploy Orbis on its own servers or local desktops within contracted modules, campuses, and seats. All intellectual property rights in the software, source code, and DocForge remain exclusively with Mulverse.",
          ],
        },
        {
          heading: "2. Databases & Backups",
          paragraphs: [
            "Orbis follows an on-premise, local-first architecture: databases (SQLite for local desktop mode or PostgreSQL for institutional servers) reside entirely on infrastructure owned and controlled by the institution.",
            "Orbis Desktop includes an automated backup scheduler with integrity verification and a pre-restore safety snapshot, which administrators or users may disable or reconfigure at their discretion. In PostgreSQL deployments, database backups remain the sole responsibility of the institution's deployment and operations team.",
          ],
          bullets: [
            "Mulverse accepts no liability for data loss, corruption, or downtime resulting from institutional negligence, including disabling automatic backups, deleting database files, hardware/storage failure, power loss, or ransomware/security incidents on the institution's network.",
            "The institution is solely responsible for maintaining tested, encrypted, off-site backups before upgrades, migrations, or restore operations.",
          ],
        },
        {
          heading: "3. Prohibited Use & Access",
          paragraphs: [
            "Users and institutions must not misuse Orbis or compromise the integrity of academic or financial records:",
          ],
          bullets: [
            "Tampering with grades, examination seating or secret numbers, attendance logs (biometric/RFID/camera), double-entry ledger records, or financial receipts.",
            "Bypassing or tampering with licensing/entitlement enforcement, reverse-engineering, decompiling, or unauthorized redistribution.",
            "Exploiting local network discovery or APIs for unauthorized access or data extraction outside granted permissions.",
            "The institution is solely responsible for governing staff roles (RBAC), securing credentials, reviewing audit logs, and any internal misuse.",
          ],
        },
        {
          heading: "4. AI & Financial Operations",
          paragraphs: [
            "AI curriculum linking and Ask Orbis outputs are assistive tools only; the institution and academic staff remain responsible for reviewing and verifying accuracy prior to academic or operational reliance.",
            "The institution is solely responsible for accounting accuracy, fees, currencies, taxes, regulatory compliance, and its agreements with any third-party payment gateways or AI providers it enables. Mulverse is not a party to financial disputes between the institution and students or guardians.",
          ],
        },
        {
          heading: "5. Liability & Termination",
          paragraphs: [
            "Orbis is provided under the applicable licensing agreement. To the maximum extent permitted by law, Mulverse's aggregate liability shall not exceed the license fees paid by the institution in the preceding 12 months, and Mulverse shall not be liable for indirect, consequential, or data/profit loss damages.",
            "Mulverse may suspend or terminate a license upon material breach without affecting institutional data stored on the institution's own servers. For licensing or legal inquiries, contact mulverseco@gmail.com or hello@mulverse.com.",
          ],
        },
      ],
    },
    ar: {
      eyebrow: "Orbis",
      title: "شروط الاستخدام",
      lead: "تنظم هذه الشروط استخدام منظومة Orbis التعليمية (الخادم، سطح المكتب، الويب، الجوال، وDocForge) المقدّمة من مالفيرس.",
      sections: [
        {
          heading: "1. النطاق والترخيص",
          paragraphs: [
            "صُمّم نظام Orbis للعمل داخل المؤسسات التعليمية والأكاديمية والبحثية مثل الجامعات، شبكات المدارس، المعاهد المهنية، والأكاديميات (ذات المقر الواحد أو الفروع المتعددة)، ويشمل حسابات الإدارة والكادر التعليمي والمالي والطلاب وأولياء الأمور.",
            "تمنح مالفيرس المؤسسة ترخيصاً غير حصري وغير قابل للتحويل لتشغيل المنظومة على خوادمها أو أجهزتها المحلية وفق الخطة والوحدات والفروع المتعاقد عليها، وتبقى جميع حقوق الملكية الفكرية للبرمجيات والشيفرة ومحرك DocForge مملوكة بالكامل لمالفيرس.",
          ],
        },
        {
          heading: "2. قواعد البيانات والنسخ الاحتياطي",
          paragraphs: [
            "يعمل Orbis ببنية محلية وسيادة كاملة على البيانات (On-Premise / Local-First)؛ حيث تُحفظ قواعد البيانات (SQLite في الوضع المحلي على سطح المكتب، أو PostgreSQL على خوادم المؤسسة) بالكامل ضمن البنية التحتية الخاصة بالمؤسسة.",
            "يوفر تطبيق سطح المكتب آلية نسخ احتياطي تلقائي وجدولة دورية مع التحقق من سلامة الملفات ونسخة أمان قبل الاستعادة، كما يتيح للمستخدم أو مسؤول النظام إمكانية تعطيل النسخ الاحتياطي التلقائي أو تعديل فتراته ومساره. وفي حال التشغيل عبر PostgreSQL تقع مسؤولية جدولة النسخ الاحتياطي لقاعدة البيانات وحفظها خارجياً على عاتق المؤسسة وفريقها التقني.",
          ],
          bullets: [
            "لا تتحمل مالفيرس أي مسؤولية قانونية أو مالية عن فقدان البيانات أو تلفها أو توقف العمل الناتج عن إهمال المؤسسة أو تقصيرها، بما في ذلك إيقاف النسخ الاحتياطي التلقائي، حذف ملفات قواعد البيانات، أعطال الأقراص الصلبة والخوادم، انقطاع التيار الكهربائي، أو هجمات الفدية على شبكة المؤسسة.",
            "المؤسسة مسؤولة وحدها عن الاحتفاظ بنسخ احتياطية خارجية مشفرة ومفحوصة بشكل دوري قبل إجراء أي تحديثات أو ترحيل بيانات أو عمليات استعادة.",
          ],
        },
        {
          heading: "3. الاستخدام المحظور والصلاحيات",
          paragraphs: [
            "يُحظر تماماً استخدام Orbis أو أي من مكوناته في أي نشاط غير قانوني أو يضر بسلامة البيانات الأكاديمية أو المالية:",
          ],
          bullets: [
            "التلاعب بسجلات الدرجات أو الاختبارات أو أرقام الجلوس والأرقام السرية أو سجلات الحضور والانصراف (البصمة/RFID/الكاميرا) أو القيود المحاسبية المزدوجة والإيصالات المالية.",
            "محاولة تعطيل أو تجاوز نظام التحقق من التراخيص والصلاحيات، أو إجراء هندسة عكسية، أو فك تجميع الشيفرة، أو إعادة توزيعها دون إذن كتابي.",
            "استغلال الوصول عبر الشبكة المحلية أو واجهات البرمجة لتنفيذ وصول غير مصرح به أو استخراج بيانات خارج نطاق الصلاحيات الممنوحة.",
            "تتحمل المؤسسة وحدها مسؤولية إدارة حسابات موظفيها وصلاحياتهم (RBAC) وتأمين كلمات المرور ومراجعة سجلات التدقيق، وتتحمل تبعات أي إساءة استخدام داخلية.",
          ],
        },
        {
          heading: "4. الذكاء الاصطناعي والمعاملات المالية",
          paragraphs: [
            "تُعد مخرجات الذكاء الاصطناعي وربط المناهج (Ask Orbis) أدوات مساعدة فقط، وتتحمل المؤسسة والكادر الأكاديمي مسؤولية مراجعتها والتحقق من دقتها قبل الاعتماد أو التقييم.",
            "تتحمل المؤسسة وحدها مسؤولية صحة القيود المحاسبية والرسوم والعملات والضرائب والالتزامات التنظيمية، وكذلك علاقتها بمزودي بوابات الدفع أو مزودي الذكاء الاصطناعي الخارجيين الذين تفعلهم بنفسها، ولا تُعد مالفيرس طرفاً في أي نزاع مالي بين المؤسسة والطلاب أو أولياء الأمور.",
          ],
        },
        {
          heading: "5. حدود المسؤولية والإنهاء",
          paragraphs: [
            "يُقدَّم النظام وفق اتفاقية الترخيص المعتمدة، وبأقصى حد يسمح به القانون لا تتجاوز المسؤولية الإجمالية لمالفيرس قيمة رسوم الترخيص المدفوعة عن الاثني عشر شهراً السابقة للواقعة، دون أي مسؤولية عن الأضرار غير المباشرة أو التبعية أو فقدان الأرباح أو البيانات.",
            "يحق لمالفيرس تعليق أو إنهاء الترخيص عند الإخلال الجوهري بهذه الشروط دون المساس ببقاء بيانات المؤسسة على خوادمها المحلية. للاستفسارات القانونية أو الترخيص: mulverseco@gmail.com أو hello@mulverse.com.",
          ],
        },
      ],
    },
  },
  privacy: {
    en: {
      eyebrow: "Orbis",
      title: "Privacy Policy",
      lead: "This policy explains how the Orbis ecosystem handles institutional and user data.",
      sections: [
        {
          heading: "1. Data Sovereignty",
          paragraphs: [
            "Orbis operates on an on-premise, local-first model: all student, guardian, staff, academic, attendance, document, and financial records are stored on the institution's own server or local device.",
            "The deploying educational institution acts as the Data Controller, while Mulverse acts strictly as the software provider and does not harvest, sell, or host institutional databases on external cloud servers.",
          ],
        },
        {
          heading: "2. Data Processed",
          bullets: [
            "Identity & Account Records: profiles and role assignments for students, guardians, and staff.",
            "Academic, Assessment & Audit Records: schedules, attendance (including biometric/RFID/camera integrations when enabled by the institution with required legal consent), grades, audit logs, and documents issued via DocForge.",
            "Financial Records: tuition, installments, discounts, receipts, and ledger entries.",
            "Live Sessions & Curriculum: classroom audio/video streams and curriculum knowledge bases when enabled by the institution.",
          ],
        },
        {
          heading: "3. Mobile Permissions & Integrations",
          paragraphs: [
            "The Orbis mobile app requests only the permissions required to operate with your institution's server and includes no advertising or third-party tracking. Any external integrations (such as AI providers or payment gateways) are enabled solely at the institution's discretion and governed by those providers' policies:",
          ],
          bullets: [
            "Camera: used strictly to scan your institution's QR code for server pairing.",
            "Microphone: used strictly during live classroom sessions when joined by the user.",
            "Local Network (Bonjour / LAN): used strictly to discover and connect to your institution's local Orbis server.",
            "Secure On-Device Storage: used strictly to store local session credentials securely on the device.",
          ],
        },
        {
          heading: "4. Security & User Rights",
          paragraphs: [
            "The institution is responsible for securing its server and local network, encrypting backups, obtaining guardian consent for minor students where required by law, and managing retention/deletion requests. Direct record inquiries to your institution's administration, or platform privacy inquiries to hello@mulverse.com.",
          ],
        },
      ],
    },
    ar: {
      eyebrow: "Orbis",
      title: "سياسة الخصوصية",
      lead: "توضح هذه السياسة كيفية تعامل منظومة Orbis مع بيانات المؤسسات التعليمية والمستخدمين.",
      sections: [
        {
          heading: "1. سيادة البيانات",
          paragraphs: [
            "يعتمد Orbis على نموذج السيادة الكاملة على البيانات (On-Premise / Local-First)؛ حيث تُخزَّن جميع السجلات الأكاديمية والمالية وبيانات الطلاب وأولياء الأمور والموظفين على خادم المؤسسة أو جهازها المحلي فقط.",
            "تُعد المؤسسة التعليمية هي المتحكم بالبيانات (Data Controller)، بينما تقتصر صفة مالفيرس على مزود البرمجية؛ ولا تقوم مالفيرس بجمع أو بيع أو استضافة بيانات الطلاب أو السجلات المالية للمؤسسات على خوادم سحابية خارجية.",
          ],
        },
        {
          heading: "2. البيانات المعالجة",
          bullets: [
            "بيانات الهوية والحسابات: أسماء وبيانات الطلاب وأولياء الأمور والكادر الوظيفي وأدوارهم.",
            "السجلات الأكاديمية والامتحانية وسجلات التدقيق: الجداول، الحضور والغياب (بما في ذلك البصمة أو RFID أو الكاميرا إذا فعّلتها المؤسسة بعد أخذ الموافقات النظامية اللازمة)، الدرجات، والوثائق والشهادات الصادرة عبر DocForge.",
            "البيانات المالية: الرسوم الدراسية، الأقساط، الخصومات، والإيصالات المحاسبية.",
            "الجلسات المباشرة والمناهج: الصوت أو الفيديو في الفصول الافتراضية ومحتوى المناهج عند تفعيلها داخل المؤسسة.",
          ],
        },
        {
          heading: "3. أذونات الجوال والتكاملات",
          paragraphs: [
            "يطلب تطبيق Orbis على الجوال أذونات محددة للعمل مع خادم المؤسسة ولا يستخدمها لأي أغراض إعلانية أو تتبع خارجي، كما أن أي تكاملات خارجية (مثل مزودي الذكاء الاصطناعي أو بوابات الدفع) لا تُفعَّل إلا بقرار وإعداد المؤسسة وتخضع لسياسات تلك الجهات:",
          ],
          bullets: [
            "الكاميرا: لمسح رمز QR الخاص بخادم المؤسسة لربط التطبيق بها فقط.",
            "الميكروفون: للمشاركة الصوتية أثناء الحصص المباشرة فقط عند انضمام المستخدم.",
            "الشبكة المحلية (Local Network / Bonjour): لاكتشاف خادم Orbis داخل شبكة المؤسسة والاتصال به.",
            "التخزين الآمن على الجهاز (Secure Store): لحفظ رموز الجلسة وإعدادات الاتصال محلياً بأمان.",
          ],
        },
        {
          heading: "4. الأمان وحقوق المستخدمين",
          paragraphs: [
            "تتحمل المؤسسة مسؤولية تأمين خادمها وشبكتها المحلية وتشفير نسخها الاحتياطية، والحصول على موافقات أولياء الأمور عند معالجة بيانات الطلاب القُصّر، وتحديد مدد الاحتفاظ والحذف. للاستفسارات المتعلقة بسجلاتك الأكاديمية أو حسابك، يرجى التواصل مباشرة مع إدارة مؤسستك، وللاستفسارات التقنية أو القانونية الخاصة بالمنصة عبر hello@mulverse.com.",
          ],
        },
      ],
    },
  },
};
