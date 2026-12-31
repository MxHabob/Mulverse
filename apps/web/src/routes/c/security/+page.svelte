<script lang="ts">
import SeoHead from "#lib/components/seo-head.svelte";
import { getLocale } from "#lib/paraglide/runtime.js";

const locale = $derived(getLocale());
const isAr = $derived(locale === "ar");

const guarantees = [
  {
    code: "SEC-01",
    titleEn: "Ed25519 Cryptographic Licensing",
    titleAr: "تراخيص موقّعة بخوارزمية Ed25519",
    descEn:
      "Every entitlement payload is signed by rotated Ed25519 keys on the Rust control plane and verified locally with zero external network dependency.",
    descAr:
      "يتم توقيع كل حزمة صلاحيات بمفاتيح Ed25519 مدوّرة والتحقق منها محلياً دون الحاجة لاتصال خارجي.",
  },
  {
    code: "SEC-02",
    titleEn: "Zero-Trust RBAC & Audit Trails",
    titleAr: "صلاحيات دقيقة وسجل تدقيق غير قابل للتعديل",
    descEn:
      "Fine-grained department, role, and permission scoping isolates internal editorial, engineering, and customer operations.",
    descAr:
      "عزل كامل للصلاحيات عبر الأقسام والأدوار مع توثيق كل العمليات الحساسة في سجل التدقيق.",
  },
  {
    code: "SEC-03",
    titleEn: "Sovereign & Air-Gapped Readiness",
    titleAr: "جاهزية للبيئات السيادية والمعزولة",
    descEn:
      "Designed for universities, hospitals, and financial institutions requiring on-premise or LAN-isolated deployments.",
    descAr:
      "مصممة للمؤسسات التعليمية والصحية والمالية التي تتطلب تشغيلاً محلياً أو معزولاً بالكامل.",
  },
];
</script>

<SeoHead
  title={isAr ? "الأمن والموثوقية | مولفيرس" : "Security & Trust | MULVERSE"}
  description={isAr
    ? "معايير الأمن السيبراني والتشفير والحوكمة في منظومة مولفيرس."
    : "Security architecture, Ed25519 cryptography, RBAC governance, and sovereign deployment guarantees at MULVERSE."}
  path="/c/security"
  breadcrumbs={[
    { name: isAr ? "الرئيسية" : "Home", path: "/" },
    { name: isAr ? "الشركة" : "Company", path: "/c/about" },
    { name: isAr ? "الأمن" : "Security", path: "/c/security" },
  ]}
/>

<div class="mx-auto max-w-5xl px-6 py-28 md:py-36" dir={isAr ? "rtl" : "ltr"}>
  <header class="border-b border-current/15 pb-12">
    <p class="font-mono text-xs uppercase tracking-[0.2em] opacity-60">
      {isAr ? "الشركة · الأمن والموثوقية" : "Company · Security & Trust"}
    </p>
    <h1 class="mt-4 text-4xl font-semibold tracking-tight md:text-6xl">
      {isAr ? "أمن تشفيري في صميم كل منتج." : "Cryptographic certainty by design."}
    </h1>
    <p class="mt-5 max-w-3xl text-lg leading-relaxed opacity-75">
      {isAr
        ? "لا نعامل الأمان كطبقة إضافية؛ بل هو الأساس الذي تُبنى عليه كل نواة برمجية في مولفيرس."
        : "Security is not an afterthought at MULVERSE—it is the foundational invariant of our Rust platform and edge runtimes."}
    </p>
  </header>

  <section class="grid grid-cols-1 gap-6 py-14 md:grid-cols-3">
    {#each guarantees as g (g.code)}
      <div class="rounded-xl border border-current/15 p-6">
        <span class="font-mono text-xs opacity-50">{g.code}</span>
        <h2 class="mt-3 text-xl font-semibold">{isAr ? g.titleAr : g.titleEn}</h2>
        <p class="mt-3 text-sm leading-relaxed opacity-75">{isAr ? g.descAr : g.descEn}</p>
      </div>
    {/each}
  </section>
</div>
