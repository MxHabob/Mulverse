<script lang="ts">
import { PixelGlyph, prefersReducedMotion } from "@mulverse/ui";
import { getContext } from "svelte";
import Footer from "#lib/components/footer.svelte";
import NewsletterPopup from "#lib/components/newsletter-popup.svelte";
import { m } from "#lib/paraglide/messages.js";
import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";

const labs = getContext<LabsContext>(LABS_CONTEXT);
let aboutScroller: HTMLElement | undefined;
let heroOrbLayer: HTMLDivElement | undefined;
let newsletterVisible = $state(false);
let newsletterDismissed = false;
let activeFocus = $state(0);

const title = $derived.by(() => {
  labs.locale.current;
  return [m.about_title_line_one(), m.about_title_line_two()];
});
const labels = $derived.by(() => {
  labs.locale.current;
  return {
    pageTitle: m.about_page_title({ company: "Mulverse Labs" }),
    heroEyebrow: m.lab_about_hero_eyebrow(),
    heroDescription: m.lab_about_hero_description(),
    statement: m.lab_about_statement(),
    sectionEyebrow: m.lab_about_section_eyebrow(),
    focusEyebrow: m.lab_about_focus_eyebrow(),
    focusTitle: m.lab_about_focus_title(),
    sectionLabel: m.lab_section_label(),
    processTitle: m.lab_about_process_title(),
  };
});
const focusItems = $derived.by(() => {
  labs.locale.current;
  return [
    {
      title: m.lab_playground(),
      description: m.lab_about_focus_playground(),
    },
    {
      title: m.lab_research_collection(),
      description: m.lab_about_focus_research(),
    },
    {
      title: m.lab_experiments(),
      description: m.lab_about_focus_experiments(),
    },
  ];
});
const questions = $derived.by(() => {
  labs.locale.current;
  return [
    { question: m.lab_about_question_one(), answer: m.lab_about_answer_one() },
    { question: m.lab_about_question_two(), answer: m.lab_about_answer_two() },
    {
      question: m.lab_about_question_three(),
      answer: m.lab_about_answer_three(),
    },
  ];
});
const activeFocusTitle = $derived(focusItems[activeFocus]?.title ?? "");

function handleScroll(): void {
  newsletterVisible =
    (aboutScroller?.scrollTop ?? 0) > 160 && !newsletterDismissed;
}

function dismissNewsletter(): void {
  newsletterDismissed = true;
  newsletterVisible = false;
}

function handleHeroPointerMove(event: PointerEvent): void {
  if (
    event.pointerType === "touch" ||
    prefersReducedMotion() ||
    !heroOrbLayer
  ) {
    return;
  }
  const rect = heroOrbLayer.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  heroOrbLayer.style.transform = `translate3d(${(nx * -18).toFixed(1)}px, ${(ny * -14).toFixed(1)}px, 0)`;
}

function resetHeroPointer(): void {
  if (heroOrbLayer) {
    heroOrbLayer.style.transform = "translate3d(0px, 0px, 0)";
  }
}
</script>

<svelte:head>
  <title>{labels.pageTitle}</title>
</svelte:head>

<main
  bind:this={aboutScroller}
  onscroll={handleScroll}
  class="fixed inset-0 z-[1] overflow-x-hidden overflow-y-auto overscroll-y-none [-webkit-overflow-scrolling:touch] scrollbar-none bg-background text-foreground"
>
  <section
    class="relative flex min-h-[118svh] flex-col justify-end overflow-hidden bg-[#08090b] px-6 pb-[20svh] text-white md:min-h-[130svh] md:px-[8vw] md:pb-[32svh]"
    aria-labelledby="about-title"
    onpointermove={handleHeroPointerMove}
    onpointerleave={resetHeroPointer}
  >
    <div
      bind:this={heroOrbLayer}
      class="pointer-events-none absolute inset-0 overflow-hidden transition-transform duration-300 ease-out will-change-transform"
      aria-hidden="true"
    >
      <div
        class="absolute inset-0 bg-[radial-gradient(ellipse_at_55%_38%,rgb(52_46_76_/_45%),transparent_44%),radial-gradient(ellipse_at_20%_74%,rgb(34_70_85_/_30%),transparent_38%),linear-gradient(180deg,#08090b_0%,#11121a_58%,#08090b_100%)]"
      ></div>
      <div
        class="absolute start-[24%] top-[-18%] h-[95vw] w-[95vw] rounded-full border border-white/10 md:h-[68vw] md:w-[68vw]"
      ></div>
      <div
        class="absolute start-[36%] top-[-9%] h-[72vw] w-[72vw] rounded-full border border-white/10 md:h-[50vw] md:w-[50vw]"
      ></div>
      <div
        class="absolute start-[46%] top-[6%] h-[38vw] w-[38vw] rounded-full bg-[radial-gradient(circle_at_35%_32%,rgb(199_190_255_/_65%),rgb(71_83_130_/_30%)_24%,rgb(10_11_18_/_0%)_68%)] blur-sm"
      ></div>
    </div>

    <div class="relative z-10 mx-auto w-full max-w-[1500px]">
      <p class="mb-6 text-xs tracking-[0.12em] text-white/60 uppercase md:mb-8">
        {labels.heroEyebrow}
      </p>
      <h1
        id="about-title"
        class="m-0 max-w-6xl text-[clamp(3.2rem,10vw,10rem)] leading-[0.98] font-normal tracking-[-0.065em] uppercase rtl:tracking-normal"
      >
        {#each title as line (line)}
          <span class="block">{line}</span>
        {/each}
      </h1>
      <p class="mt-8 max-w-[46ch] text-base leading-relaxed text-white/70 md:mt-10 md:text-xl">
        {labels.heroDescription}
      </p>
    </div>
  </section>

  <section class="mx-auto grid max-w-7xl gap-12 px-6 py-24 md:grid-cols-12 md:px-12 md:py-36">
    <div class="md:col-start-4 md:col-span-9">
      <h2
        class="m-0 max-w-5xl text-[clamp(2.4rem,6.6vw,6.5rem)] leading-[1.05] font-normal tracking-[-0.055em] rtl:tracking-normal"
      >
        {labels.statement}
      </h2>
    </div>
    <div class="grid gap-4 md:col-start-4 md:col-span-9 md:grid-cols-3 md:gap-10">
      <p class="m-0 text-xs tracking-[0.08em] text-muted-foreground uppercase">
        {labels.sectionEyebrow}
      </p>
      <p class="m-0 max-w-[55ch] text-base leading-relaxed md:col-span-2 md:text-lg">
        {labels.heroDescription}
      </p>
    </div>
  </section>

  <section class="border-y border-foreground/15 py-20 md:py-32">
    <div class="mx-auto grid max-w-7xl gap-12 px-6 md:grid-cols-12 md:items-center md:px-12">
      <div class="md:col-span-5">
        <p class="mb-5 text-xs tracking-[0.12em] text-muted-foreground uppercase">
          {labels.focusEyebrow}
        </p>
        <h2 class="m-0 text-[clamp(2rem,4vw,4rem)] leading-[1.05] font-normal tracking-[-0.05em] rtl:tracking-normal">
          {labels.focusTitle}
        </h2>

        <ul class="mt-10 m-0 list-none p-0">
          {#each focusItems as item, index (item.title)}
            <li class="border-t border-foreground/15 last:border-b">
              <button
                class={`flex w-full items-start justify-between gap-6 py-5 text-start transition-opacity ${
                  activeFocus === index ? "opacity-100" : "opacity-55 hover:opacity-85"
                }`}
                type="button"
                aria-pressed={activeFocus === index}
                onclick={() => (activeFocus = index)}
                onmouseenter={() => (activeFocus = index)}
              >
                <span class="flex items-start gap-4">
                  <PixelGlyph
                    value={`0${index + 1}`}
                    class="mt-1.5 h-3.5 w-auto shrink-0 text-foreground/75"
                  />
                  <span>
                    <span class="mb-2 block text-lg md:text-xl">{item.title}</span>
                    <span class="block max-w-[42ch] text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </span>
                  </span>
                </span>
                <span class="pt-1 text-sm text-muted-foreground rtl:-scale-x-100" aria-hidden="true">↗</span>
              </button>
            </li>
          {/each}
        </ul>
      </div>

      <div class="md:col-start-7 md:col-span-6">
        <div
          class="relative mx-auto aspect-square w-full max-w-[560px] overflow-hidden rounded-full bg-[#08090b]"
          role="img"
          aria-label={activeFocusTitle}
        >
          <div
            class={`absolute inset-[14%] rounded-full border border-white/15 transition-transform duration-700 ${
              activeFocus === 1 ? "scale-90" : activeFocus === 2 ? "scale-105" : "scale-100"
            }`}
          ></div>
          <div
            class={`absolute inset-[21%] rounded-full transition-all duration-700 ${
              activeFocus === 0
                ? "bg-[radial-gradient(circle_at_34%_29%,#f3d9ff_0%,#9064d8_18%,#252040_54%,#08090b_74%)]"
                : activeFocus === 1
                  ? "bg-[radial-gradient(circle_at_34%_29%,#d1fbff_0%,#549bb4_18%,#1b3347_54%,#08090b_74%)]"
                  : "bg-[radial-gradient(circle_at_34%_29%,#f8f2c8_0%,#c58543_18%,#47352b_54%,#08090b_74%)]"
            }`}
          ></div>
          <div class="absolute inset-[8%] rounded-full border border-white/10"></div>
          <p
            class="absolute inset-x-0 bottom-[13%] m-0 text-center text-xs tracking-[0.14em] text-white/70 uppercase"
          >
            {activeFocusTitle}
          </p>
        </div>
      </div>
    </div>
  </section>

  <section class="mx-auto max-w-7xl px-6 py-24 md:px-12 md:py-36">
    <div class="grid gap-12 md:grid-cols-12">
      <header class="md:col-span-4">
        <p class="mb-5 text-xs tracking-[0.12em] text-muted-foreground uppercase">
          {labels.sectionLabel}
        </p>
        <h2 class="m-0 text-[clamp(2.5rem,5vw,5rem)] leading-none font-normal tracking-[-0.06em] rtl:tracking-normal">
          {labels.processTitle}
        </h2>
      </header>
      <div class="md:col-start-6 md:col-span-7">
        {#each questions as item, index (item.question)}
          <article class="grid gap-3 border-t border-foreground/20 py-6 md:grid-cols-[5rem_1fr] md:gap-6">
            <span class="pt-1 text-muted-foreground">
              <PixelGlyph value={`0${index + 1}`} class="h-4 w-auto" />
            </span>
            <div>
              <h3 class="m-0 mb-3 text-xl font-normal md:text-2xl">{item.question}</h3>
              <p class="m-0 max-w-[60ch] text-base leading-relaxed text-muted-foreground">
                {item.answer}
              </p>
            </div>
          </article>
        {/each}
      </div>
    </div>
  </section>

  <Footer />
</main>
<NewsletterPopup visible={newsletterVisible} onClose={dismissNewsletter} />
