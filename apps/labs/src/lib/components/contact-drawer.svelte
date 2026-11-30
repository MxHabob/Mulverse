<script lang="ts">
  import { Button } from "@mulverse/ui/components/ui/button";
  import { Input } from "@mulverse/ui/components/ui/input";
  import { Link } from "@mulverse/ui/components/ui/link";
  import { onMount } from "svelte";
  import { mulverse } from "@mulverse/content/company";
  import { m } from "#lib/paraglide/messages.js";
  import { getContext } from "svelte";
  import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";

  type Props = {
    open: boolean;
    onClose: () => void;
  };

  let { open, onClose }: Props = $props();
  const labs = getContext<LabsContext>(LABS_CONTEXT);
  let email = $state("");
  let subscribed = $state(false);
  let time = $state(new Date());
  let panel = $state<HTMLDialogElement | null>(null);
  let closeButton = $state<HTMLButtonElement | null>(null);

  const socialLinks = mulverse.socialLinks.filter((link) => link.name !== "Website");
  const closeLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_close_panel();
  });
  const drawerCloseLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_close_drawer();
  });
  const sectionLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_section_label();
  });
  const experiments = $derived.by(() => {
    labs.locale.current;
    return [m.lab_playground(), m.lab_research_collection(), m.lab_experiments()];
  });
  const followMulverseLabel = $derived.by(() => {
    labs.locale.current;
    return m.footer_follow_mulverse();
  });
  const followLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_follow();
  });
  const newsletterLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_newsletter_label();
  });
  const newsletterNote = $derived.by(() => {
    labs.locale.current;
    return m.lab_newsletter_popup_note();
  });
  const newsletterStatus = $derived.by(() => {
    labs.locale.current;
    return subscribed ? m.lab_newsletter_thank_you() : m.lab_newsletter_subscribe();
  });
  const emailLabel = $derived.by(() => {
    labs.locale.current;
    return m.footer_newsletter_email_aria();
  });
  const emailPlaceholder = $derived.by(() => {
    labs.locale.current;
    return m.lab_newsletter_email_placeholder();
  });
  const submitLabel = $derived.by(() => {
    labs.locale.current;
    return m.footer_newsletter_submit_aria();
  });
  const contactLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_nav_contact();
  });
  const contactPrompt = $derived.by(() => {
    labs.locale.current;
    return m.lab_contact_prompt();
  });
  const divisionLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_drawer_rnd_division();
  });
  const studioLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_drawer_creative_studio();
  });
  const greeting = $derived.by(() => {
    labs.locale.current;
    const hour = time.getHours();
    return hour < 5
      ? m.lab_greeting_night()
      : hour < 12
        ? m.lab_greeting_morning()
        : hour < 18
          ? m.lab_greeting_afternoon()
          : m.lab_greeting_night();
  });

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      onClose();
      return;
    }

    if (!open) return;
    if (event.key !== "Tab" || !panel) return;
    const focusable = Array.from(
      panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])')
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  function handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    if (email.trim()) subscribed = true;
  }

  $effect(() => {
    if (!open || !panel) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  });

  onMount(() => {
    window.addEventListener("keydown", handleKeydown, true);
    const timer = window.setInterval(() => (time = new Date()), 1000);
    return () => {
      window.removeEventListener("keydown", handleKeydown, true);
      window.clearInterval(timer);
    };
  });
</script>

<div
  class={`fixed inset-0 z-[100] transition-[visibility] duration-[560ms] ${open ? "visible pointer-events-auto delay-0" : "invisible pointer-events-none"}`}
  aria-hidden={!open}
  inert={!open}
>
  <button
    class={`absolute inset-0 h-full w-full border-0 bg-[oklch(0.08_0.02_270_/_42%)] p-0 opacity-0 backdrop-saturate-[0.85] transition-opacity duration-[560ms] [transition-timing-function:cubic-bezier(0.2,0.8,0.2,1)] ${open ? "opacity-100" : ""}`}
    type="button"
    aria-label={drawerCloseLabel}
    tabindex="-1"
    onclick={onClose}
  ></button>
  <dialog
    open
    bind:this={panel}
    class={`absolute inset-x-0 bottom-0 z-[1] m-0 block h-[89svh] w-full max-w-none overflow-hidden overscroll-contain border-0 bg-background px-[4.75rem] text-foreground [scrollbar-width:none] [&::-webkit-scrollbar]:hidden transition-transform duration-[650ms] [transition-timing-function:cubic-bezier(0.2,0.8,0.2,1)] [@media(max-height:700px)]:pt-[28px] [@media(max-height:700px)]:pb-[18px] max-[768px]:overflow-hidden max-[768px]:px-5 max-[768px]:pt-[18px] max-[768px]:pb-3 [@media(max-width:768px)_and_(max-height:700px)]:px-4 [@media(max-width:768px)_and_(max-height:700px)]:!py-2 ${open ? "[transform:translateY(0)]" : "[transform:translateY(102%)]"}`}
    aria-modal={open}
    aria-labelledby="lab-drawer-title"
  >
    <div class="static max-[768px]:flex max-[768px]:min-h-16 max-[768px]:items-center max-[768px]:justify-between [@media(max-width:768px)_and_(max-height:700px)]:!min-h-12">
      <Link
        variant="muted"
        class="absolute top-[125px] start-[4.75rem] font-[Helvetica_Neue,Arial,sans-serif] text-[clamp(22px,1.25vw,24px)] leading-none font-bold tracking-[0.01em] text-foreground no-underline [direction:ltr] max-[768px]:static max-[768px]:text-[20px]"
        href="/"
        >MULVERSE<span class="mx-[9px] text-[color-mix(in_srgb,var(--foreground)_55%,transparent)]">:</span>LABS</Link
      >
      <Button
        bind:ref={closeButton}
        variant="ghost"
        size="icon"
        class="!absolute !top-[92px] !end-[4.75rem] !z-[2] !grid !h-[28px] !w-[28px] !place-items-center !rounded-none !border-0 !bg-transparent !p-0 text-foreground cursor-pointer hover:opacity-65 [&_svg]:h-[22px] [&_svg]:w-[22px] [&_svg]:[stroke-width:1.5] max-[768px]:!static max-[768px]:!h-6 max-[768px]:!w-6"
        type="button"
        aria-label={closeLabel}
        onclick={onClose}
      >
        ×
      </Button>
    </div>

    <div
      class="absolute top-[92px] end-[4.75rem] bottom-[126px] start-[4.75rem] grid grid-cols-12 grid-rows-[40px_180px_minmax(120px,1fr)] gap-x-4 max-[768px]:relative max-[768px]:inset-auto max-[768px]:grid-cols-1 max-[768px]:grid-rows-[auto_auto_auto_auto] max-[768px]:min-h-0 max-[768px]:content-start max-[768px]:gap-[clamp(10px,2vh,24px)] max-[768px]:overflow-hidden [@media(max-width:768px)_and_(max-height:700px)]:gap-2"
    >
      <div class="col-start-4 col-span-3 row-start-1 mb-[22px] pt-[3px] text-[color-mix(in_srgb,var(--foreground)_55%,transparent)] max-[768px]:col-start-1 max-[768px]:row-start-1 max-[768px]:m-0 max-[768px]:pt-0">
        <span class="block text-[0.62rem] tracking-[0.16em] text-[color-mix(in_srgb,var(--foreground)_55%,transparent)] uppercase">{sectionLabel}</span>
      </div>
      <section class="col-start-4 col-span-4 row-start-2 pt-[10px] max-[768px]:col-start-1 max-[768px]:row-start-2 max-[768px]:m-0 max-[768px]:pt-0" aria-labelledby="lab-drawer-title">
        <h2 class="m-0 text-[clamp(30px,1.9vw,36px)] leading-[1.02] font-normal tracking-[-0.035em] max-[768px]:text-[clamp(30px,9vw,42px)] [@media(max-width:768px)_and_(max-height:700px)]:!text-[clamp(24px,8vw,34px)]" id="lab-drawer-title">
          {#each experiments as item (item)}
            {item.toUpperCase()}<br />
          {/each}
        </h2>
      </section>
      <nav class="col-start-10 col-span-3 row-start-1 row-span-2 flex flex-col items-start gap-3 pt-[3px] max-[768px]:hidden" aria-label={followMulverseLabel}>
        <span class="mb-4 block text-[0.62rem] tracking-[0.16em] text-[color-mix(in_srgb,var(--foreground)_55%,transparent)] uppercase">{followLabel}</span>
        {#each socialLinks as link (link.name)}
          <Link
            variant="secondary"
            class="inline-flex items-center text-[0.95rem] leading-none text-foreground no-underline hover:opacity-65"
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {link.name.toUpperCase()}
          </Link>
        {/each}
      </nav>
      <section class="col-start-4 col-span-4 row-start-3 self-start pt-[3px] max-[768px]:col-start-1 max-[768px]:row-start-3 max-[768px]:m-0 max-[768px]:pt-0" aria-labelledby="lab-drawer-newsletter">
        <span class="mb-4 block text-[0.62rem] tracking-[0.16em] text-[color-mix(in_srgb,var(--foreground)_55%,transparent)] uppercase">{newsletterLabel}</span>
        <form class="flex flex-col" onsubmit={handleSubmit}>
          <span id="lab-drawer-newsletter" class="mt-[18px] mb-[14px] block text-[1.17rem] max-[768px]:mt-3 max-[768px]:mb-[10px] max-[768px]:text-[14px] [@media(max-width:768px)_and_(max-height:700px)]:!my-[6px] [@media(max-width:768px)_and_(max-height:700px)]:!text-[12px]">
            {newsletterStatus}
            {#if !subscribed}<small class="text-[0.72rem] text-[color-mix(in_srgb,var(--foreground)_55%,transparent)] max-[768px]:text-[9px]"> ({newsletterNote})</small>{/if}
          </span>
          <label class="grid h-16 w-[min(100%,460px)] grid-cols-[minmax(0,1fr)_68px] items-center rounded-[10px] border-[1.5px] border-current max-[768px]:h-14 max-[768px]:w-full max-[768px]:grid-cols-[minmax(0,1fr)_56px] [@media(max-width:768px)_and_(max-height:700px)]:h-12">
            <span class="sr-only">{emailLabel}</span>
            <Input
              class="!h-full !w-full !rounded-[9px] !border-0 !bg-transparent px-4 py-0 text-[1.45rem] text-foreground placeholder:text-[color-mix(in_srgb,var(--foreground)_48%,transparent)] !shadow-none !outline-none focus:!shadow-none focus:!outline-none focus-visible:!shadow-none focus-visible:!outline-none max-[768px]:text-[14px]"
              bind:value={email}
              type="email"
              placeholder={emailPlaceholder}
              aria-label={emailLabel}
              required
            />
            <Button
              class="!mx-auto !grid !h-[42px] !w-[42px] !place-items-center !rounded-full !border-0 !bg-foreground !p-0 cursor-pointer max-[768px]:!h-9 max-[768px]:!w-9 [@media(max-width:768px)_and_(max-height:700px)]:!h-8 [@media(max-width:768px)_and_(max-height:700px)]:!w-8"
              type="submit"
              variant="ghost"
              size="icon-lg"
              aria-label={submitLabel}
            >
              {#if email.trim().length > 0}
                <svg
                  class="h-3 w-3 rtl:-scale-x-100"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 12h18" />
                  <path d="m15 6 6 6-6 6" />
                </svg>
              {:else}
                <span class="h-2 w-2 rounded-full bg-background" aria-hidden="true"></span>
              {/if}
            </Button>
          </label>
        </form>
      </section>
      <section class="col-start-10 col-span-3 row-start-3 self-start flex flex-col items-start gap-4 pt-[3px] max-[768px]:col-start-1 max-[768px]:row-start-4 max-[768px]:m-0 max-[768px]:gap-2 max-[768px]:pt-0 [@media(max-width:768px)_and_(max-height:700px)]:!gap-1" aria-labelledby="lab-drawer-contact">
        <span class="mb-4 block text-[0.62rem] tracking-[0.16em] text-[color-mix(in_srgb,var(--foreground)_55%,transparent)] uppercase">{contactLabel}</span>
        <h3 id="lab-drawer-contact" class="sr-only">{contactPrompt}</h3>
        <Link
          variant="secondary"
          class="inline-flex items-center text-[0.95rem] leading-none text-foreground no-underline hover:opacity-65 max-[768px]:text-[14px]"
          href="mailto:hello@mulverse.com"
          >HELLO@MULVERSE.COM</Link
        >
      </section>
    </div>

    <footer class="absolute end-[4.75rem] bottom-[42px] start-[4.75rem] grid grid-cols-12 items-end gap-x-4 max-[768px]:static max-[768px]:grid-cols-[1fr_auto]">
      <span class="col-span-3 col-start-1 self-end font-[Helvetica_Neue,Arial,sans-serif] text-[3.2rem] tracking-[-0.08em] max-[768px]:hidden">©{time.getFullYear()}</span>
      <div class="col-start-4 col-span-6 grid gap-2 text-[0.95rem] max-[768px]:hidden">
        <span>{divisionLabel.toUpperCase()}</span>
        <span>{studioLabel.toUpperCase()} <b dir="ltr" class="font-normal"><span class="inline-block rtl:-scale-x-100" aria-hidden="true">↗</span> MULVERSE</b></span>
      </div>
      <div class="col-start-10 col-span-2 flex items-center justify-start gap-[14px] max-[768px]:col-span-full max-[768px]:col-start-1 max-[768px]:justify-between">
        <time class="font-[Helvetica_Neue,Arial,sans-serif] [direction:ltr] text-[1.05rem] max-[768px]:text-[14px] [@media(max-width:768px)_and_(max-height:700px)]:!text-[12px]" datetime={time.toISOString()}>
          {time.toLocaleTimeString(labs.locale.current === "ar" ? "ar" : "en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}
        </time>
        <span class="rounded-full bg-foreground px-[10px] py-[7px] text-[9px] tracking-[0.08em] text-background">{greeting.toUpperCase()}</span>
      </div>
      <span class="col-start-12 justify-self-end font-mono text-[34px] leading-[0.7] font-bold max-[768px]:hidden" aria-hidden="true">M</span>
    </footer>
  </dialog>
</div>
