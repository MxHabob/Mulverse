<script lang="ts">
import SeoHead from "#lib/components/seo-head.svelte";
import { getLocale } from "#lib/paraglide/runtime.js";

const locale = $derived(getLocale());
const isAr = $derived(locale === "ar");

const pillars = [
  {
    code: "01",
    titleEn: "Unified Multi-Product Fabric",
    titleAr: "نسيج موحّد لمنتجات متعددة",
    descEn:
      "Every MULVERSE product—Orbis, Authen, Safar, Pharsy, Mlivent, PainFX, and Malak Box—shares one identity, licensing, and telemetry core.",
    descAr:
      "تعمل جميع منتجات مولفيرس على نواة واحدة للهوية والتراخيص والمزامنة، مما يتيح التوسع المؤسسي دون تجزئة.",
  },
  {
    code: "02",
    titleEn: "Local-First & Sovereign Resilience",
    titleAr: "مرونة محلية وسيادة رقمية",
    descEn:
      "Critical institutions cannot pause when connectivity drops. Our Ed25519 cryptographic runtime guarantees deterministic operation online and air-gapped.",
    descAr:
      "المؤسسات الحيوية لا تتوقف عند انقطاع الشبكة. تضمن بنيتنا التشفيرية تشغيلاً حتمياً في البيئات المتصلة والمعزولة.",
  },
  {
    code: "03",
    titleEn: "Applied, Auditable Intelligence",
    titleAr: "ذكاء اصطناعي تطبيقي قابل للتدقيق",
    descEn:
      "We build human-in-the-loop AI systems that augment operators with traceable, bilingual Arabic-English precision.",
    descAr:
      "نصمم أنظمة ذكاء اصطناعي تعزز قدرات الفرق البشرية بدقة ثنائية اللغة وقابلية كاملة للتتبع والمراجعة.",
  },
];
</script>

<SeoHead
  title={isAr ? "الرؤية | مولفيرس" : "Vision | MULVERSE"}
  description={isAr
    ? "رؤية مولفيرس لبناء بنية برمجية عالمية موحدة للمؤسسات."
    : "MULVERSE's long-term vision for unified, resilient, multi-product enterprise software."}
  path="/c/vision"
  breadcrumbs={[
    { name: isAr ? "الرئيسية" : "Home", path: "/" },
    { name: isAr ? "الشركة" : "Company", path: "/c/about" },
    { name: isAr ? "الرؤية" : "Vision", path: "/c/vision" },
  ]}
/>

<div class="mx-auto max-w-5xl px-6 py-28 md:py-36" dir={isAr ? "rtl" : "ltr"}>
  <header class="border-b border-current/15 pb-12">
    <p class="font-mono text-xs uppercase tracking-[0.2em] opacity-60">
      {isAr ? "الشركة · الرؤية والاستراتيجية" : "Company · Vision & Thesis"}
    </p>
    <h1 class="mt-4 text-4xl font-semibold tracking-tight md:text-6xl">
      {isAr
        ? "هندسة الجيل القادم من البنية البرمجية للمؤسسات."
        : "Engineering the next generation of institutional software."}
    </h1>
    <p class="mt-6 max-w-3xl text-lg leading-relaxed opacity-75">
      {isAr
        ? "تأسست مولفيرس على قناعة واضحة: المؤسسات الحديثة تستحق برمجيات دقيقة وسريعة وموحدة تجمع بين جمال التصميم وصلابة الأنظمة الموزعة."
        : "MULVERSE was founded on a clear thesis: modern institutions deserve precision software that unites architectural clarity with distributed-systems resilience."}
    </p>
  </header>

  <section class="grid grid-cols-1 gap-8 py-16 md:grid-cols-3">
    {#each pillars as pillar (pillar.code)}
      <article class="flex flex-col justify-between rounded-xl border border-current/15 p-6">
        <div>
          <span class="font-mono text-xs opacity-50">{pillar.code}</span>
          <h2 class="mt-3 text-xl font-semibold tracking-tight">
            {isAr ? pillar.titleAr : pillar.titleEn}
          </h2>
          <p class="mt-3 text-sm leading-relaxed opacity-75">
            {isAr ? pillar.descAr : pillar.descEn}
          </p>
        </div>
      </article>
    {/each}
  </section>

  <section class="rounded-2xl border border-current/15 p-8 md:p-12">
    <h2 class="text-2xl font-semibold tracking-tight">
      {isAr ? "استكشف منظومتنا" : "Explore the Ecosystem"}
    </h2>
    <p class="mt-3 max-w-2xl text-sm leading-relaxed opacity-75">
      {isAr
        ? "تعرّف على منتجاتنا، اقرأ أحدث الأوراق الهندسية في المركز الإعلامي، أو انضم إلى فريقنا."
        : "Discover our active product suite, read engineering deep-dives in our Media Center, or join the team building MULVERSE."}
    </p>
    <div class="mt-6 flex flex-wrap gap-3">
      <a href="/p" class="rounded-full border border-current/25 px-5 py-2.5 text-sm font-medium transition hover:border-current">
        {isAr ? "المنتجات" : "Explore Products"}
      </a>
      <a href="/m" class="rounded-full border border-current/25 px-5 py-2.5 text-sm font-medium transition hover:border-current">
        {isAr ? "المركز الإعلامي" : "Media Center"}
      </a>
      <a href="/c/careers" class="rounded-full border border-current/25 px-5 py-2.5 text-sm font-medium transition hover:border-current">
        {isAr ? "الوظائف" : "Open Roles"}
      </a>
    </div>
  </section>
</div>
