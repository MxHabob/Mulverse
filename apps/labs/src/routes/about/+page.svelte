<script lang="ts">
  import { getContext } from "svelte";
  import Footer from "#lib/components/footer.svelte";
  import NewsletterPopup from "#lib/components/newsletter-popup.svelte";
  import { m } from "#lib/paraglide/messages.js";
  import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";

  const labs = getContext<LabsContext>(LABS_CONTEXT);
  let aboutScroller: HTMLElement | undefined;
  let newsletterVisible = $state(false);
  let newsletterDismissed = false;
  const title = $derived.by(() => {
    labs.locale.current;
    return [m.about_title_line_one(), m.about_title_line_two()];
  });
  const expertise = $derived.by(() => {
    labs.locale.current;
    return [
      m.lab_about_expertise_one(),
      m.lab_about_expertise_two(),
      m.lab_about_expertise_three(),
      m.lab_about_expertise_four(),
    ];
  });

  function handleScroll(): void {
    newsletterVisible = (aboutScroller?.scrollTop ?? 0) > 160 && !newsletterDismissed;
  }

  function dismissNewsletter(): void {
    newsletterDismissed = true;
    newsletterVisible = false;
  }
</script>

<svelte:head>
  <title>{m.about_page_title({ company: "Mulverse Labs" })}</title>
</svelte:head>

<main
  bind:this={aboutScroller}
  onscroll={handleScroll}
  class="fixed inset-0 z-[1] overflow-x-hidden overflow-y-auto overscroll-contain scrollbar-none bg-background text-foreground"
>
  <div class="mx-auto w-full max-w-7xl px-6 pt-32 pb-20 md:px-12 md:pt-40 md:pb-24">
    <header class="border-b border-foreground/15 pb-10 md:pb-14">
      <p class="mb-6 text-xs tracking-[0.12em] text-muted-foreground uppercase md:mb-8">
        {m.lab_about_hero_eyebrow()}
      </p>
      <h1
        class="m-0 max-w-5xl text-[clamp(3rem,8vw,7.5rem)] leading-[1.05] font-normal tracking-[-0.06em] rtl:tracking-normal"
      >
        {#each title as line (line)}
          <span class="block">{line}</span>
        {/each}
      </h1>
    </header>

    <section
      class="grid gap-10 border-b border-foreground/15 py-10 md:grid-cols-3 md:gap-8 md:py-14"
    >
      <article class="min-w-0">
        <h2 class="mb-4 text-xs font-normal tracking-[0.08em] text-muted-foreground uppercase">
          {m.lab_about_question_one()}
        </h2>
        <p class="m-0 max-w-[38ch] text-lg leading-relaxed md:text-xl">
          {m.lab_about_answer_one()}
        </p>
      </article>
      <article class="min-w-0">
        <h2 class="mb-4 text-xs font-normal tracking-[0.08em] text-muted-foreground uppercase">
          {m.lab_about_question_two()}
        </h2>
        <p class="m-0 max-w-[38ch] text-lg leading-relaxed md:text-xl">
          {m.lab_about_answer_two()}
        </p>
      </article>
      <article class="min-w-0">
        <h2 class="mb-4 text-xs font-normal tracking-[0.08em] text-muted-foreground uppercase">
          {m.lab_about_question_three()}
        </h2>
        <p class="m-0 max-w-[38ch] text-lg leading-relaxed md:text-xl">
          {m.lab_about_answer_three()}
        </p>
      </article>
    </section>

    <section class="grid gap-6 pt-8 md:grid-cols-[minmax(0,1fr)_2fr] md:gap-12 md:pt-10">
      <h2 class="m-0 text-xs font-normal tracking-[0.08em] text-muted-foreground uppercase">
        {m.lab_about_focus_eyebrow()}
      </h2>
      <ul class="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
        {#each expertise as item (item)}
          <li class="flex items-center gap-3 text-sm md:text-base">
            <span class="text-muted-foreground" aria-hidden="true">—</span>
            <span>{item}</span>
          </li>
        {/each}
      </ul>
    </section>
  </div>
  <Footer />
</main>
<NewsletterPopup visible={newsletterVisible} onClose={dismissNewsletter} />
