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

<main
  class="fixed inset-0 z-[1] overflow-x-hidden overflow-y-auto overscroll-contain scrollbar-none bg-[var(--background)] text-[var(--foreground)] scroll-smooth [-webkit-overflow-scrolling:touch]"
>
  <section
    class="relative isolate h-svh min-h-[620px] overflow-hidden bg-background p-0 text-foreground max-[768px]:min-h-[540px]"
    aria-labelledby="lab-about-title"
  >
    <div
      class="pointer-events-none absolute -z-[1] inset-0 h-full w-full [background:radial-gradient(ellipse_at_50%_48%,transparent_14%,color-mix(in_srgb,var(--background)_12%,transparent)_48%,var(--background)_110%),linear-gradient(90deg,color-mix(in_srgb,var(--background)_30%,transparent),transparent_58%)]"
      aria-hidden="true"
    ></div>
    <div
      class="absolute -z-[1] aspect-square w-[clamp(112px,12.5vw,196px)] rounded-full [inset-inline-end:8.5%] [inset-block-end:8%] bg-gradient-to-br from-neutral-50 via-neutral-200 to-neutral-400 [box-shadow:0_0_70px_color-mix(in_srgb,var(--foreground)_5%,transparent)] max-[768px]:w-[23vw] max-[768px]:[inset-inline-end:8%] max-[768px]:[inset-block-end:7%]"
      aria-hidden="true"
    ></div>
    <div
      class="absolute [inset-inline:clamp(28px,8vw,122px)] [inset-block-start:28%] max-[768px]:[inset-inline:24px]"
    >
      <p
        class="m-0 mb-[clamp(26px,4vh,42px)] text-[clamp(12px,1.15vw,17px)] tracking-[0.04em] uppercase max-[768px]:mb-[26px]"
      >
        {m.lab_about_hero_eyebrow()}
      </p>
      <h1
        id="lab-about-title"
        class="m-0 max-w-[14ch] text-[clamp(4rem,9vw,9.5rem)] [font-weight:var(--font-weight-regular)] tracking-[-0.07em] leading-[0.98] rtl:tracking-[0] rtl:leading-[1.45] max-[768px]:max-w-[15ch] max-[768px]:text-[clamp(3.2rem,11.5vw,5.2rem)]"
      >
        <span class="block text-foreground">{title[0]}</span>
        <span class="block text-foreground">{title[1]}</span>
      </h1>
      <ul
        class="mt-[clamp(30px,5vh,50px)] grid list-none gap-[2px] p-0 max-[768px]:mt-[30px]"
        aria-label={m.lab_about_focus_eyebrow()}
      >
        {#each expertise as item (item)}
          <li
            class="flex items-center gap-[10px] text-[clamp(11px,1.2vw,16px)] tracking-[0.08em] leading-[1.25] uppercase max-[768px]:text-[11px]"
          >
            <span aria-hidden="true">→</span><span>{item}</span>
          </li>
        {/each}
      </ul>
    </div>
    <Link
      variant="muted"
      class="[inset-inline-start:auto] [inset-inline-end:clamp(28px,8vw,122px)] [inset-block-end:34px] z-[1] text-white/65 max-[768px]:text-[8px] max-[768px]:[inset-inline-end:24px] max-[768px]:[inset-block-end:22px]"
      href="#lab-about-content"
    >
      <span>{m.about_scroll_to_explore()}</span>
      <span aria-hidden="true">↓</span>
    </Link>
  </section>

  <section
    id="lab-about-content"
    class="grid grid-cols-[repeat(12,minmax(0,1fr))] gap-x-6 gap-y-[5rem] bg-[var(--background)] px-[clamp(28px,8vw,122px)] pt-[clamp(5rem,11vh,9rem)] pb-[clamp(8rem,18vh,14rem)] text-[var(--foreground)] max-[1024px]:grid-cols-[minmax(0,1fr)] max-[1024px]:gap-y-16 max-[768px]:gap-[3.2rem] max-[768px]:px-6 max-[768px]:py-[5rem] max-[768px]:pb-24"
  >
    <article class="min-w-0 col-[1/span_7] row-[1/span_2] max-[1024px]:col-[1] max-[1024px]:row-auto">
      <h2
        class="m-0 mb-[1.4rem] text-[clamp(11px,1vw,14px)] italic [font-weight:var(--font-weight-regular)] tracking-[0.04em] leading-[1.2] uppercase max-[768px]:mb-4"
      >
        {m.lab_about_question_one()}
      </h2>
      <p
        class="m-0 max-w-[38ch] text-[clamp(1.5rem,2.45vw,2.45rem)] [font-weight:var(--font-weight-regular)] tracking-[-0.025em] leading-[1.3] rtl:tracking-[0] rtl:leading-[1.45] max-[1024px]:max-w-[38ch] max-[768px]:max-w-none max-[768px]:text-[clamp(1.2rem,4.7vw,1.6rem)] max-[768px]:leading-[1.45]"
      >
        {m.lab_about_answer_one()}
      </p>
    </article>
    <article class="min-w-0 col-[8/-1] row-[1] max-[1024px]:col-[1] max-[1024px]:row-auto">
      <h2
        class="m-0 mb-[1.4rem] text-[clamp(11px,1vw,14px)] italic [font-weight:var(--font-weight-regular)] tracking-[0.04em] leading-[1.2] uppercase max-[768px]:mb-4"
      >
        {m.lab_about_question_two()}
      </h2>
      <p
        class="m-0 text-[clamp(1.2rem,1.8vw,1.8rem)] [font-weight:var(--font-weight-regular)] tracking-[-0.025em] leading-[1.42] rtl:tracking-[0] rtl:leading-[1.45] max-[768px]:text-[clamp(1.2rem,4.7vw,1.6rem)] max-[768px]:leading-[1.45]"
      >
        {m.lab_about_answer_two()}
      </p>
    </article>
    <article class="min-w-0 col-[8/-1] row-[2] max-[1024px]:col-[1] max-[1024px]:row-auto">
      <h2
        class="m-0 mb-[1.4rem] text-[clamp(11px,1vw,14px)] italic [font-weight:var(--font-weight-regular)] tracking-[0.04em] leading-[1.2] uppercase max-[768px]:mb-4"
      >
        {m.lab_about_question_three()}
      </h2>
      <p
        class="m-0 text-[clamp(1.2rem,1.8vw,1.8rem)] [font-weight:var(--font-weight-regular)] tracking-[-0.025em] leading-[1.42] rtl:tracking-[0] rtl:leading-[1.45] max-[768px]:text-[clamp(1.2rem,4.7vw,1.6rem)] max-[768px]:leading-[1.45]"
      >
        {m.lab_about_answer_three()}
      </p>
    </article>
  </section>
</main>
