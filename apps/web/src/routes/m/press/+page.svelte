<script lang="ts">
import { onMount } from "svelte";
import type { MediaAsset } from "@mulverse/sdk";
import { mulverse } from "@mulverse/content/company";
import SeoHead from "#lib/components/seo-head.svelte";
import { getPublicPressAssets } from "#lib/api/platform.js";
import { getLocale } from "#lib/paraglide/runtime.js";

const locale = $derived(getLocale());
const isAr = $derived(locale === "ar");

let assets = $state<MediaAsset[]>([]);
let copiedHex = $state("");

const brandColors = [
  { name: "Void Black", hex: "#050507", role: "Primary Dark Canvas" },
  { name: "Nordic Paper", hex: "#fafafa", role: "Primary Light Canvas" },
  { name: "Obsidian Slate", hex: "#111216", role: "Elevated Dark Surface" },
  { name: "Singularity Cobalt", hex: "#3857ff", role: "Primary Brand Signal" },
  { name: "Horizon Ember", hex: "#ff4d2d", role: "Secondary Signal" },
  { name: "Nebula Violet", hex: "#a855f7", role: "Research Accent" },
];

onMount(async () => {
  assets = await getPublicPressAssets();
});

function copyHex(hex: string): void {
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    void navigator.clipboard.writeText(hex);
    copiedHex = hex;
    setTimeout(() => {
      copiedHex = "";
    }, 1500);
  }
}
</script>

<SeoHead
  title={isAr ? "المكتبة الصحفية | مالفيرس" : "Press Kit & Media Resources | MULVERSE"}
  description={isAr
    ? "الشعارات الرسمية لمالفيرس، لوحة الألوان، والمواد الإعلامية المعتمدة للصحافة."
    : "Official MULVERSE logos, brand palette, typography specs, and approved press assets."}
  path="/m/press"
  pageType="CollectionPage"
  breadcrumbs={[
    { name: isAr ? "الرئيسية" : "Home", path: "/" },
    { name: isAr ? "المركز الإعلامي" : "Media Center", path: "/m" },
    { name: isAr ? "المكتبة الصحفية" : "Press Kit", path: "/m/press" },
  ]}
/>

<div class="mx-auto min-h-[100svh] max-w-5xl px-4 py-24 sm:px-6 sm:py-28 md:py-32" dir={isAr ? "rtl" : "ltr"}>
  <header class="border-b border-current/15 pb-8 sm:pb-10">
    <a
      href="/m"
      class="inline-flex items-center gap-1.5 rounded-full border border-current/15 px-3.5 py-1.5 text-xs font-medium transition hover:border-current/40 hover:bg-current/[0.04]"
    >
      {isAr ? "→ العودة إلى المركز الإعلامي" : "← Media Center"}
    </a>
    <h1 class="mt-4 text-4xl font-semibold tracking-tight md:text-6xl">
      {isAr ? "المكتبة الصحفية والهوية" : "Press Kit & Media Resources"}
    </h1>
    <p class="mt-4 max-w-2xl text-base leading-relaxed opacity-75">
      {isAr
        ? "المواد البصرية الرسمية، الشعارات المتجهية، ومعايير الهوية المعتمدة للنشر الصحفي والإعلامي."
        : "Approved logos, brand colors, and official media assets for press, partners, and event organizers."}
    </p>
  </header>

  <!-- Official Press Assets -->
  {#if assets.length > 0}
    <section class="py-12 border-b border-current/15">
      <h2 class="text-2xl font-semibold tracking-tight">
        {isAr ? "الشعارات والمواد الرسمية" : "Official Brand Assets"}
      </h2>
      <div class="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {#each assets as asset (asset.id)}
          <div class="flex flex-col justify-between rounded-xl border border-current/15 p-5">
            <div>
              <div class="flex h-36 items-center justify-center overflow-hidden rounded-lg border border-current/10 bg-current/[0.03] p-4">
                {#if asset.kind === "video"}
                  <span class="font-mono text-xs opacity-60">VIDEO ASSET</span>
                {:else}
                  <img src={asset.url} alt={isAr ? asset.alt_ar || asset.title_ar : asset.alt_en || asset.title_en} class="max-h-28 w-auto object-contain" />
                {/if}
              </div>
              <h3 class="mt-4 font-semibold text-sm">{isAr ? asset.title_ar : asset.title_en}</h3>
              {#if asset.caption_en || asset.caption_ar}
                <p class="mt-1 text-xs opacity-70">{isAr ? asset.caption_ar || asset.caption_en : asset.caption_en}</p>
              {/if}
            </div>
            <div class="mt-4 flex items-center justify-between border-t border-current/10 pt-3 font-mono text-xs">
              <span class="opacity-60">{asset.mime_type}</span>
              <a href={asset.url} download class="underline underline-offset-4">
                {isAr ? "تحميل" : "Download"}
              </a>
            </div>
          </div>
        {/each}
      </div>
    </section>
  {/if}

  <!-- Brand Color Tokens -->
  <section class="py-12 border-b border-current/15">
    <h2 class="text-2xl font-semibold tracking-tight">
      {isAr ? "ألوان الهوية الرسمية" : "Official Brand Palette"}
    </h2>
    <div class="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
      {#each brandColors as color (color.hex)}
        <button
          type="button"
          onclick={() => copyHex(color.hex)}
          class="text-start rounded-xl border border-current/15 p-4 transition hover:border-current/45"
        >
          <div class="h-14 w-full rounded-lg border border-current/15" style="background: {color.hex}"></div>
          <div class="mt-3 font-medium text-sm">{color.name}</div>
          <div class="mt-0.5 flex items-center justify-between font-mono text-xs opacity-65">
            <span>{color.hex}</span>
            <span>{copiedHex === color.hex ? "Copied" : "Copy"}</span>
          </div>
          <div class="mt-1 text-[11px] opacity-55">{color.role}</div>
        </button>
      {/each}
    </div>
  </section>

  <!-- Press Contact -->
  <section class="py-12">
    <h2 class="text-xl font-semibold">{isAr ? "للتواصل الإعلامي" : "Media Inquiries"}</h2>
    <p class="mt-2 text-sm opacity-75">
      {isAr
        ? "لطلبات المقابلات أو البيانات الصحفية المخصصة، تواصل عبر البريد الرسمي أو نموذج التواصل."
        : `For interviews, briefings, or custom press requests, contact ${mulverse.contact.generalEmail} or use our Press Desk.`}
    </p>
    <a href="/c/contact" class="mt-4 inline-block rounded-full border border-current/25 px-5 py-2 text-sm font-medium transition hover:border-current">
      {isAr ? "تواصل مع المكتب الصحفي" : "Contact Press Desk"}
    </a>
  </section>
</div>
