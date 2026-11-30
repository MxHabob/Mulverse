<script lang="ts">
  import { mulverse } from "@mulverse/content/company";
  import { getContext } from "svelte";
  import { m } from "#lib/paraglide/messages.js";
  import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";

  const labs = getContext<LabsContext>(LABS_CONTEXT);
  const socialLinks = mulverse.socialLinks.filter((link) => link.name !== "Website");
  const areaLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_section_label();
  });
  const followLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_follow();
  });
  const contactLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_nav_contact();
  });
  const followMulverseLabel = $derived.by(() => {
    labs.locale.current;
    return m.footer_follow_mulverse();
  });
  const contactPrompt = $derived.by(() => {
    labs.locale.current;
    return m.lab_contact_prompt();
  });
  const experiments = $derived.by(() => {
    labs.locale.current;
    return [m.lab_playground(), m.lab_research_collection(), m.lab_experiments()];
  });
</script>

<footer
  class="border-t border-border/40 text-foreground"
>
  <div
    class="grid grid-cols-1 gap-y-10 px-[4.2vw] py-12 text-start md:grid-cols-3 md:gap-10 md:py-16 max-md:px-6"
  >
    <section aria-labelledby="about-footer-area">
      <p class="mb-5 text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
        {areaLabel}
      </p>
      <h2
        id="about-footer-area"
        class="m-0 flex flex-col items-start text-[clamp(1.8rem,2.1vw,2.45rem)] leading-[1.2] font-normal tracking-[-0.045em] uppercase"
      >
        {#each experiments as item (item)}
          <span>{item}</span>
        {/each}
      </h2>
    </section>

    <nav aria-label={followMulverseLabel}>
      <p class="mb-5 text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
        {followLabel}
      </p>
      <ul class="m-0 flex list-none flex-col items-start gap-1 p-0">
        {#each socialLinks as link (link.name)}
          <li>
            <a
              class="text-lg leading-tight font-normal uppercase transition-opacity hover:opacity-65 focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-4"
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {link.name}
            </a>
          </li>
        {/each}
      </ul>
    </nav>

    <section aria-labelledby="about-footer-contact">
      <p class="mb-5 text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
        {contactLabel}
      </p>
      <h2 id="about-footer-contact" class="sr-only">{contactPrompt}</h2>
      <a
        class="text-lg leading-tight font-normal uppercase transition-opacity hover:opacity-65 focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-4"
        href="mailto:hello@mulverse.com"
      >
        HELLO@MULVERSE.COM
      </a>
    </section>

    <span class="hidden md:block md:justify-self-end md:self-end" aria-hidden="true">
      <span class="relative block h-8 w-7">
        <span class="absolute top-0 start-0 h-8 w-2 bg-current"></span>
        <span class="absolute bottom-0 start-0 h-2 w-7 bg-current"></span>
      </span>
    </span>
  </div>
</footer>
