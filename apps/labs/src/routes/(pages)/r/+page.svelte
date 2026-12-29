<script lang="ts">
import { getContext } from "svelte";
import Footer from "#lib/components/footer.svelte";
import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";
import type { PageData } from "./$types";

let { data }: { data: PageData } = $props();

const labs = getContext<LabsContext>(LABS_CONTEXT);
const isAr = $derived(labs.locale.current === "ar");
const papers = $derived(data.papers);
</script>

<svelte:head>
  <title>{isAr ? "الأبحاث والتجارب | مختبر مالفيرس" : "Research & Experiments | Mulverse Labs"}</title>
</svelte:head>

<main
  class="min-h-screen w-full overflow-y-auto px-4 pb-20 pt-28 sm:px-6 lg:px-12"
  dir={isAr ? "rtl" : "ltr"}
>
  <div class="mx-auto max-w-[90rem]">
    <header class="border-b border-foreground/15 pb-8">
      <p class="font-mono text-xs uppercase tracking-widest text-foreground/60">
        {isAr ? "مختبر مالفيرس · R&D" : "Mulverse Labs · R&D"}
      </p>
      <h1 class="mt-3 text-3xl font-medium tracking-tight sm:text-5xl">
        {isAr ? "الأبحاث والتجارب التفاعلية" : "Research & Interactive Exhibits"}
      </h1>
    </header>

    {#if papers.length === 0}
      <div class="py-20 text-center text-sm text-foreground/60">
        {isAr ? "لا توجد أبحاث منشورة حالياً." : "No published research experiments yet."}
      </div>
    {:else}
      <div class="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {#each papers as paper (paper.id)}
          <article class="flex flex-col justify-between overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-6 transition hover:border-foreground/25">
            <div>
              {#if paper.og_image_url}
                <div class="mb-4 aspect-[16/10] w-full overflow-hidden rounded-xl bg-foreground/5">
                  <img
                    src={paper.og_image_url}
                    alt={isAr ? paper.title_ar : paper.title_en}
                    class="h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              {/if}
              <div class="flex items-center justify-between font-mono text-[11px] uppercase text-foreground/55">
                <span>{paper.product_slug || paper.post_type}</span>
                <span>{paper.reading_time_minutes} {isAr ? "د" : "min"}</span>
              </div>
              <h2 class="mt-2.5 text-xl font-medium tracking-tight">
                {isAr ? paper.title_ar : paper.title_en}
              </h2>
              {#if paper.excerpt_en || paper.excerpt_ar}
                <p class="mt-2 text-sm leading-relaxed text-foreground/70 line-clamp-3">
                  {isAr ? paper.excerpt_ar || paper.excerpt_en : paper.excerpt_en}
                </p>
              {/if}
            </div>

            <div class="mt-6 flex flex-wrap items-center gap-3 pt-4 border-t border-foreground/10 text-xs font-medium">
              {#if paper.product_slug}
                <a
                  href="/mv/{paper.product_slug}"
                  class="rounded-full bg-foreground px-4 py-1.5 text-background transition hover:opacity-85"
                >
                  {isAr ? "فتح التجربة" : "Open Exhibit"}
                </a>
              {/if}
              <a
                href="https://www.mulverse.com/m/{paper.slug}"
                target="_blank"
                rel="noopener noreferrer"
                class="rounded-full border border-foreground/20 px-4 py-1.5 transition hover:border-foreground/50"
              >
                {isAr ? "قراءة الورقة ↗" : "Read Paper ↗"}
              </a>
            </div>
          </article>
        {/each}
      </div>
    {/if}

    <div class="mt-16">
      <Footer />
    </div>
  </div>
</main>
