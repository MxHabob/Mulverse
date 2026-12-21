# MULVERSE Brand Identity Kit — Master Guidelines Index
**دليل الهوية المؤسسية الكامل لعلامة مالفيرس (MULVERSE للتقنية والابتكار)**

---

## Directory Architecture (هيكل الملفات)

```text
brand/
├── master/                         # الهوية الأم (MULVERSE Master Identity)
│   ├── BRAND-STRATEGY.md           # استراتيجية العلامة المعتمدة
│   ├── MASTER-IDENTITY.md          # دليل الهوية الأم (الشعار، الألوان، الخطوط، الحركة)
│   ├── logos/
│   │   ├── svg/                    # الشعار الأصلي + النسخ + القفل الأفقي والرأسي وثنائي اللغة
│   │   ├── png/                    # تصديرات PNG عالية الدقة (1024px–2160px)
│   │   └── pdf/                    # ملفات PDF جاهزة للطباعة
│   ├── colors/                     # لوحة الألوان 60-30-10 (SVG + PNG)
│   ├── visual-elements/            # الأيقونات والشبكة الهندسية (SVG + PNG)
│   └── applications/               # نماذج تطبيقية (موقع، بطاقة تواصل اجتماعي، بطاقة أعمال)
├── universe-system/                # نظام الأكوان الإبداعية (Universe Identity System)
│   ├── UNIVERSE-SYSTEM.md          # بروتوكول الارتباط الكوني وقواعد العزل والإضافة
│   └── _template/                  # قالب إنشاء كون جديد لا نهائياً
├── universes/                      # الأكوان المستقلة (Independent Universe Kits)
│   ├── 01-cryo-void/               # MV-U01: عالم الفراغ الجليدي
│   ├── 02-solar-ember/             # MV-U02: عالم الجمر الشمسي
│   ├── 03-monolith-mono/           # MV-U03: عالم المونوليث الأحادي
│   └── 04-chroma-toon/             # MV-U04: عالم الكرتون اللوني
├── tokens/                         # Design Tokens (W3C JSON, CSS Variables, TypeScript)
└── guidelines/
    ├── MULVERSE-Brand-Guidelines.md
    ├── MULVERSE-Brand-Kit-Visual-Book.pdf
    └── mulverse-brand-book.html    # كتاب الهوية التفاعلي
```

---

## Quick Verification Checklist
1. **Master Mark Integrity:** `brand/master/logos/svg/mulverse-mark-original.svg` preserves the exact `277×367` vector path untouched.
2. **60-30-10 Color Discipline:** Documented in HEX, RGB, HSL, and OKLCH with WCAG AA/AAA contrast verification.
3. **Bilingual EN/AR Typography:** `Inter Variable` + `IBM Plex Sans Arabic` + `JetBrains Mono` (all SIL OFL 1.1).
4. **Radical Universe Autonomy:** 4 flagship universes (`Cryo Void`, `Solar Ember`, `Monolith Mono`, `Chroma Toon`) prove total aesthetic independence while anchored via the **Invariant Silhouette + `MULVERSE // MV-UXX` Signature Strip**.
