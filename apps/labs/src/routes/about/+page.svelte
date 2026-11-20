<script lang="ts">
  import { Link } from "@mulverse/ui/components/ui/link";
  import { getContext } from "svelte";
  import { m } from "#lib/paraglide/messages.js";
  import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";

  const labs = getContext<LabsContext>(LABS_CONTEXT);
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
</script>

<svelte:head>
  <title>{m.about_page_title({ company: "Mulverse Labs" })}</title>
</svelte:head>

<main class="lab-about">
  <section class="lab-about__hero" aria-labelledby="lab-about-title">
    <div class="lab-about__hero-vignette" aria-hidden="true"></div>
    <div class="lab-about__hero-sphere" aria-hidden="true"></div>
    <div class="lab-about__hero-content">
      <p class="lab-about__hero-label">{m.lab_about_hero_eyebrow()}</p>
      <h1 id="lab-about-title"><span>{title[0]}</span><span>{title[1]}</span></h1>
      <ul class="lab-about__expertise" aria-label={m.lab_about_focus_eyebrow()}>
        {#each expertise as item (item)}
          <li><span aria-hidden="true">→</span><span>{item}</span></li>
        {/each}
      </ul>
    </div>
    <Link variant="muted" class="lab-about__scroll-cue" href="#lab-about-content">
      <span>{m.about_scroll_to_explore()}</span>
      <span aria-hidden="true">↓</span>
    </Link>
  </section>

  <section id="lab-about-content" class="lab-about__content">
    <article class="lab-about__faq lab-about__faq--1">
      <h2 class="lab-about__question">{m.lab_about_question_one()}</h2>
      <p class="lab-about__answer">{m.lab_about_answer_one()}</p>
    </article>
    <article class="lab-about__faq lab-about__faq--2">
      <h2 class="lab-about__question">{m.lab_about_question_two()}</h2>
      <p class="lab-about__answer">{m.lab_about_answer_two()}</p>
    </article>
    <article class="lab-about__faq lab-about__faq--3">
      <h2 class="lab-about__question">{m.lab_about_question_three()}</h2>
      <p class="lab-about__answer">{m.lab_about_answer_three()}</p>
    </article>
  </section>
</main>
