<script lang="ts">
import { prefersReducedMotion } from "@mulverse/ui";
import { getContext, onMount } from "svelte";
import Footer from "#lib/components/footer.svelte";
import TextReveal from "#lib/components/text-reveal.svelte";
import NewsletterPopup from "#lib/components/newsletter-popup.svelte";
import YggdrasilCanvas from "#lib/components/yggdrasil-tree/yggdrasil-canvas.svelte";
import { m } from "#lib/paraglide/messages.js";
import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";
import { attachSmoothScroll } from "#lib/smooth-scroll";

const labs = getContext<LabsContext>(LABS_CONTEXT);
let aboutScroller: HTMLElement | undefined;
let scrollContent: HTMLElement | undefined;
let statementHeading: HTMLElement | undefined;
let heroRevealed = $state(false);
let statementRevealed = $state(false);
let newsletterVisible = $state(false);
let newsletterDismissed = false;
let heroPointerX = $state(0);
let heroPointerY = $state(0);
let scrollProgress = $state(0);

const title = $derived.by(() => {
  labs.locale.current;
  return [m.lab_about_title_line_one(), m.lab_about_title_line_two()];
});
const labels = $derived.by(() => {
  labs.locale.current;
  return {
    pageTitle: m.about_page_title({ company: "Mulverse Labs" }),
    heroDescription: m.lab_about_hero_description(),
    statement: m.lab_about_statement(),
    sectionDescription: m.lab_about_section_description(),
  };
});

onMount(() => {
  if (!aboutScroller || !scrollContent) return;

  const reduced = prefersReducedMotion();
  if (reduced) {
    heroRevealed = true;
    statementRevealed = true;
  } else {
    requestAnimationFrame(() => {
      heroRevealed = true;
    });
  }

  let observer: IntersectionObserver | undefined;
  if (!reduced && statementHeading) {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          statementRevealed = true;
          observer?.disconnect();
        }
      },
      { root: aboutScroller, rootMargin: "0px 0px -12% 0px", threshold: 0.15 },
    );
    observer.observe(statementHeading);
  }

  const cleanupScroll = attachSmoothScroll(
    aboutScroller,
    scrollContent,
    (scrollTop, limit) => {
      newsletterVisible = scrollTop > 160 && !newsletterDismissed;
      scrollProgress =
        limit > 0 ? Math.min(Math.max(scrollTop / limit, 0), 1) : 0;
    },
  );

  return () => {
    observer?.disconnect();
    cleanupScroll();
  };
});

function dismissNewsletter(): void {
  newsletterDismissed = true;
  newsletterVisible = false;
}

function handlePointerMove(event: PointerEvent): void {
  if (
    event.pointerType === "touch" ||
    prefersReducedMotion() ||
    !aboutScroller
  ) {
    return;
  }
  const rect = aboutScroller.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  heroPointerX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  heroPointerY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
}

function resetPointer(): void {
  heroPointerX = 0;
  heroPointerY = 0;
}
</script>

<svelte:head>
  <title>{labels.pageTitle}</title>
</svelte:head>

<main
  bind:this={aboutScroller}
  onpointermove={handlePointerMove}
  onpointerleave={resetPointer}
  class="fixed inset-0 z-[1] overflow-x-hidden overflow-y-auto overscroll-y-none [-webkit-overflow-scrolling:touch] scrollbar-none bg-background text-foreground"
>
  <YggdrasilCanvas
    class="fixed inset-0 z-0"
    theme={labs.theme.resolved}
    pointerX={heroPointerX}
    pointerY={heroPointerY}
    {scrollProgress}
  />
  <div
    class="pointer-events-none fixed inset-0 z-[1] bg-gradient-to-b from-transparent via-background/30 to-background/75"
    aria-hidden="true"
  ></div>

  <div bind:this={scrollContent} class="relative z-10">

  <section
    class="relative z-10 flex min-h-[105svh] flex-col justify-end px-6 pb-[16svh] md:min-h-[115svh] md:px-[8vw] md:pb-[22svh]"
    aria-labelledby="about-title"
  >
    <div class="mx-auto w-full max-w-[1500px]">
      <h1
        id="about-title"
        class="m-0 max-w-6xl text-[clamp(3.2rem,10vw,10rem)] leading-[1.08] font-normal tracking-[-0.065em] uppercase rtl:tracking-normal"
      >
        {#each title as line, index (line)}
          <TextReveal
            text={line}
            variant="headline"
            revealed={heroRevealed}
            delay={90 + index * 110}
            class="block py-[0.06em]"
          />
        {/each}
      </h1>
      <p class="mt-8 max-w-[46ch] text-base leading-relaxed text-foreground/75 md:mt-10 md:text-xl">
        <TextReveal text={labels.heroDescription} variant="body" revealed={heroRevealed} delay={280} />
      </p>
    </div>
  </section>

  <section
    class="relative z-10 mx-auto grid max-w-7xl gap-12 px-6 py-28 md:grid-cols-12 md:px-12 md:py-44"
  >
    <div bind:this={statementHeading} class="md:col-start-2 md:col-span-10">
      <h2
        class="m-0 max-w-6xl text-[clamp(2.5rem,6.8vw,6.8rem)] leading-[1.16] font-normal tracking-[-0.055em] text-foreground rtl:tracking-normal"
      >
        <TextReveal text={labels.statement} variant="headline" revealed={statementRevealed} />
      </h2>
    </div>
    <div class="md:col-start-2 md:col-span-10">
      <p class="m-0 max-w-[55ch] text-base leading-relaxed text-foreground/75 md:text-lg">
        <TextReveal text={labels.sectionDescription} variant="body" revealed={statementRevealed} delay={200} />
      </p>
    </div>
  </section>

  <div class="relative z-10">
    <Footer />
  </div>
  </div>
</main>
<NewsletterPopup visible={newsletterVisible} onClose={dismissNewsletter} />
