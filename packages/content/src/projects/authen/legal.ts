import type { ProjectLegalDocumentSet } from "../types";

export const authenLegal: ProjectLegalDocumentSet = {
  effectiveDate: "2026-12-27",
  version: "v1.0",
  terms: {
    en: {
      eyebrow: "Authen",
      title: "Terms of Service",
      lead: "These terms govern the use of Authen AI media verification and biometric authenticity services across Web, Desktop, and Mobile.",
      sections: [
        {
          heading: "1. Scope & License",
          paragraphs: [
            "Authen provides AI-assisted deepfake detection, forensic metadata inspection, and multi-layer biometric verification for individuals and organizations.",
            "Mulverse grants you a non-exclusive, revocable license to access Authen within your active plan. All neural models, detection pipelines, and software IP remain exclusively with Mulverse.",
          ],
        },
        {
          heading: "2. Probabilistic AI Results",
          paragraphs: [
            "Authenticity scores, heatmaps, and liveness indicators are probabilistic analytical outputs, not an absolute legal, judicial, or forensic guarantee.",
            "Users and reviewers must apply independent human verification before making legal, financial, journalistic, or security decisions based on Authen outputs.",
          ],
        },
        {
          heading: "3. Acceptable Use & Consent",
          paragraphs: [
            "You represent that you hold all necessary rights and consents for any image, video, or voice sample submitted for analysis:",
          ],
          bullets: [
            "Do not upload unlawful, non-consensual, or infringing media, or use Authen for harassment or unauthorized surveillance.",
            "Do not probe, benchmark for evasion, reverse-engineer, or extract model weights or APIs without written authorization.",
          ],
        },
        {
          heading: "4. Service Availability & Updates",
          paragraphs: [
            "Mulverse may update detection models and API endpoints to improve accuracy and security without prior notice.",
          ],
        },
        {
          heading: "5. Liability & Termination",
          paragraphs: [
            "To the maximum extent permitted by law, Mulverse is not liable for decisions made in reliance on detection scores or indirect damages, and aggregate liability is limited to fees paid in the preceding 12 months.",
          ],
        },
      ],
    },
    ar: {
      eyebrow: "Authen",
      title: "شروط الاستخدام",
      lead: "تنظم هذه الشروط استخدام منصة Authen للتحقق من موثوقية الوسائط وكشف التزييف العميق عبر الويب وسطح المكتب والجوال.",
      sections: [
        {
          heading: "1. النطاق والترخيص",
          paragraphs: [
            "يوفر Authen خدمات فحص التزييف العميق بالذكاء الاصطناعي، وتحليل البيانات الوصفية، والتحقق البيومتري متعدد الطبقات للأفراد والمؤسسات.",
            "تمنح مالفيرس المستخدم ترخيصاً غير حصري وقابلاً للإلغاء ضمن خطته النشطة، وتبقى جميع النماذج العصبية وحقوق الملكية الفكرية مملوكة بالكامل لمالفيرس.",
          ],
        },
        {
          heading: "2. الطبيعة الاحتمالية لنتائج الذكاء الاصطناعي",
          paragraphs: [
            "تُعد نسب الموثوقية والخرائط الحرارية ومؤشرات الحيوية مخرجات تحليلية احتمالية، ولا تمثل شهادة قضائية أو جنائية قاطعة.",
            "يتحمل المستخدم والمراجع مسؤولية التحقق البشري المستقل قبل اتخاذ أي قرارات قانونية أو مالية أو إعلامية أو أمنية بناءً على النتائج.",
          ],
        },
        {
          heading: "3. الاستخدام المقبول والموافقات",
          paragraphs: [
            "تقرّ بامتلاكك جميع الحقوق والموافقات النظامية لأي صورة أو فيديو أو عينة صوتية تُرفع للفحص:",
          ],
          bullets: [
            "يُحظر رفع وسائط غير قانونية أو دون موافقة أصحابها، أو استخدام المنصة في المضايقة أو المراقبة غير المصرح بها.",
            "يُحظر اختبار ثغرات النماذج أو إجراء هندسة عكسية أو استخراج أوزان النماذج أو واجهات البرمجة دون إذن كتابي.",
          ],
        },
        {
          heading: "4. التحديثات وتوافر الخدمة",
          paragraphs: [
            "يجوز لمالفيرس تحديث نماذج الكشف وواجهات البرمجة لتحسين الدقة والأمان دون إشعار مسبق.",
          ],
        },
        {
          heading: "5. حدود المسؤولية والإنهاء",
          paragraphs: [
            "بأقصى حد يسمح به القانون، لا تتحمل مالفيرس مسؤولية القرارات المتخذة بناءً على مؤشرات الفحص، وتقتصر المسؤولية الإجمالية على الرسوم المدفوعة خلال الاثني عشر شهراً السابقة.",
          ],
        },
      ],
    },
  },
  privacy: {
    en: {
      eyebrow: "Authen",
      title: "Privacy Policy",
      lead: "This policy explains how Authen processes submitted media, metadata, and biometric verification signals.",
      sections: [
        {
          heading: "1. Media & Biometric Processing",
          paragraphs: [
            "Submitted images, video frames, audio clips, and liveness/iris/voice signals are processed solely to generate authenticity scores, heatmaps, and verification results.",
          ],
        },
        {
          heading: "2. Retention & Non-Sale",
          paragraphs: [
            "Mulverse does not sell submitted media or biometric data or share it with third-party advertisers. Temporary analysis artifacts are purged according to session and plan retention rules.",
          ],
        },
        {
          heading: "3. Security & Access Controls",
          paragraphs: [
            "All media uploads and verification requests are transmitted over encrypted channels with strict access isolation.",
          ],
        },
        {
          heading: "4. Your Rights & Contact",
          paragraphs: [
            "You may request deletion of account records or verification logs by contacting hello@mulverse.com.",
          ],
        },
      ],
    },
    ar: {
      eyebrow: "Authen",
      title: "سياسة الخصوصية",
      lead: "توضح هذه السياسة كيفية معالجة Authen للوسائط المرفوعة والبيانات الوصفية وإشارات التحقق البيومتري.",
      sections: [
        {
          heading: "1. معالجة الوسائط والبيانات البيومترية",
          paragraphs: [
            "تُعالج الصور ومقاطع الفيديو والصوت وإشارات الحيوية والقزحية والصوت لغرض واحد فقط هو احتساب مؤشرات الموثوقية وإظهار الخرائط الحرارية.",
          ],
        },
        {
          heading: "2. الاحتفاظ وعدم البيع",
          paragraphs: [
            "لا تبيع مالفيرس الوسائط المرفوعة أو البيانات البيومترية ولا تشاركها مع شبكات الإعلانات، وتُحذف ملفات الفحص المؤقتة وفق سياسات الجلسة والخطة.",
          ],
        },
        {
          heading: "3. الأمان وعزل الوصول",
          paragraphs: [
            "تُنقل جميع ملفات الفحص عبر قنوات مشفرة مع عزل صارم للصلاحيات.",
          ],
        },
        {
          heading: "4. حقوقك والتواصل",
          paragraphs: [
            "يمكنك طلب حذف بيانات حسابك أو سجلات الفحص عبر التواصل مع hello@mulverse.com.",
          ],
        },
      ],
    },
  },
};
