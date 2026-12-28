<script lang="ts">
import { mulverse } from "@mulverse/content/company";
import { projects } from "@mulverse/content/projects";
import SeoHead from "#lib/components/seo-head.svelte";
import { getLocale } from "#lib/paraglide/runtime.js";

const locale = $derived(getLocale());
const isAr = $derived(locale === "ar");

const sections = [
  {
    href: "/c/about",
    code: "01",
    titleEn: "About MULVERSE",
    titleAr: "عن مولفيرس",
    descEn: "Our story, design philosophy, partner ecosystem, and awards.",
    descAr: "قصتنا، فلسفة التصميم، شركاء النجاح، والجوائز.",
  },
  {
    href: "/c/vision",
    code: "02",
    titleEn: "Vision & Charter",
    titleAr: "الرؤية والميثاق",
    descEn:
      "Our long-term architectural thesis for multi-product institutional software.",
    descAr: "رؤيتنا طويلة المدى لبناء بنية برمجية موحدة للمؤسسات.",
  },
  {
    href: "/c/security",
    code: "03",
    titleEn: "Security & Trust",
    titleAr: "الأمن والموثوقية",
    descEn:
      "Ed25519 cryptography, zero-trust RBAC, and sovereign offline guarantees.",
    descAr: "تشفير Ed25519، التحكم بالصلاحيات، والتشغيل السيادي الآمن.",
  },
  {
    href: "/c/careers",
    code: "04",
    titleEn: "Careers",
    titleAr: "الوظائف",
    descEn: "Open engineering, design, and research roles across MULVERSE.",
    descAr: "الفرص الوظيفية المتاحة في الهندسة والتصميم والأبحاث.",
  },
  {
    href: "/m",
    code: "05",
    titleEn: "Media Center",
    titleAr: "المركز الإعلامي",
    descEn: "Newsroom, product announcements, engineering notes, and events.",
    descAr: "الأخبار، إعلانات المنتجات، الهندسة التقنية، والفعاليات.",
  },
  {
    href: "/m/press",
    code: "06",
    titleEn: "Press Kit & Resources",
    titleAr: "المكتبة الصحفية",
    descEn: "Official logos, brand palette, and approved media materials.",
    descAr: "الشعارات الرسمية، ألوان الهوية، والمواد الإعلامية المعتمدة.",
  },
  {
    href: "/c/contact",
    code: "07",
    titleEn: "Contact & Press Desk",
    titleAr: "التواصل",
    descEn:
      "Enterprise deployments, media inquiries, and strategic partnerships.",
    descAr: "حلول المؤسسات، التواصل الإعلامي، والشراكات الاستراتيجية.",
  },
];
</script>

<SeoHead
  title={isAr ? "الشركة | مولفيرس" : "Company | MULVERSE"}
  description={mulverse.description}
  path="/c"
/>

<div class="mx-auto max-w-6xl px-6 py-28 md:py-36" dir={isAr ? "rtl" : "ltr"}>
  <header class="border-b border-current/15 pb-12">
    <p class="font-mono text-xs uppercase tracking-[0.2em] opacity-60">
      {isAr ? "مؤسسة مولفيرس" : "MULVERSE · Corporate"}
    </p>
    <h1 class="mt-4 text-4xl font-semibold tracking-tight md:text-6xl">
      {isAr
        ? "نبني أنظمة تقنية متكاملة تدوم."
        : "Building enduring software infrastructure for global institutions."}
    </h1>
    <p class="mt-5 max-w-3xl text-lg leading-relaxed opacity-75">
      {mulverse.vision}
    </p>
  </header>

  <section class="grid grid-cols-1 gap-4 py-12 sm:grid-cols-3 border-b border-current/15">
    <div class="rounded-xl border border-current/15 p-6">
      <div class="font-mono text-xs uppercase opacity-60">{isAr ? "المنتجات" : "Active Products"}</div>
      <div class="mt-2 text-3xl font-semibold">{projects.length}</div>
    </div>
    <div class="rounded-xl border border-current/15 p-6">
      <div class="font-mono text-xs uppercase opacity-60">{isAr ? "العمارة" : "Core Runtime"}</div>
      <div class="mt-2 text-3xl font-semibold">Rust · Ed25519</div>
    </div>
    <div class="rounded-xl border border-current/15 p-6">
      <div class="font-mono text-xs uppercase opacity-60">{isAr ? "اللغات" : "Native Experience"}</div>
      <div class="mt-2 text-3xl font-semibold">EN / AR</div>
    </div>
  </section>

  <section class="py-12">
    <div class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {#each sections as item (item.href)}
        <a
          href={item.href}
          class="flex flex-col justify-between rounded-xl border border-current/15 p-6 transition hover:border-current/50"
        >
          <div>
            <span class="font-mono text-xs opacity-50">{item.code}</span>
            <h2 class="mt-3 text-xl font-semibold tracking-tight">
              {isAr ? item.titleAr : item.titleEn}
            </h2>
            <p class="mt-2 text-sm leading-relaxed opacity-75">
              {isAr ? item.descAr : item.descEn}
            </p>
          </div>
          <span class="mt-5 font-mono text-xs underline underline-offset-4 opacity-70">
            {isAr ? "استكشف ←" : "Explore →"}
          </span>
        </a>
      {/each}
    </div>
  </section>
</div>
