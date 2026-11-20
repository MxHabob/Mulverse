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

<div class:is-open={open} class="lab-drawer" aria-hidden={!open} inert={!open}>
  <button
    class="lab-drawer__backdrop"
    type="button"
    aria-label={m.lab_close_drawer()}
    tabindex="-1"
    onclick={onClose}
  ></button>
  <dialog
    open
    bind:this={panel}
    class="lab-drawer__panel"
    aria-modal={open}
    aria-labelledby="lab-drawer-title"
  >
    <div class="lab-drawer__top">
      <Link variant="muted" class="lab-drawer__brand" href="/">MULVERSE<span>:</span>LABS</Link>
      <Button
        bind:ref={closeButton}
        variant="ghost"
        size="icon"
        class="lab-drawer__close"
        type="button"
        aria-label={closeLabel}
        onclick={onClose}
      >
        ×
      </Button>
    </div>

    <div class="lab-drawer__content">
      <div class="lab-drawer__area">
        <span class="lab-drawer__eyebrow">{m.lab_section_label()}</span>
      </div>
      <section class="lab-drawer__about" aria-labelledby="lab-drawer-title">
        <h2 id="lab-drawer-title">
          {m.lab_playground().toUpperCase()}<br />
          {m.lab_research_collection().toUpperCase()}<br />
          {m.lab_experiments().toUpperCase()}
        </h2>
      </section>
      <nav class="lab-drawer__follow" aria-label={m.footer_follow_mulverse()}>
        <span class="lab-drawer__eyebrow">{m.lab_follow()}</span>
        {#each socialLinks as link (link.name)}
          <Link variant="secondary" href={link.url} target="_blank" rel="noopener noreferrer">
            {link.name.toUpperCase()}
          </Link>
        {/each}
      </nav>
      <section class="lab-drawer__newsletter" aria-labelledby="lab-drawer-newsletter">
        <span class="lab-drawer__eyebrow">NEWSLETTER</span>
        <form onsubmit={handleSubmit}>
          <span id="lab-drawer-newsletter" class="lab-drawer__newsletter-title">
            {subscribed ? "THANK YOU" : "SUBSCRIBE"}
            {#if !subscribed}<small> (YOU MAY OPT OUT ANYTIME)</small>{/if}
          </span>
          <label class="lab-drawer__email">
            <span class="sr-only">{m.footer_newsletter_email_aria()}</span>
            <Input
              bind:value={email}
              type="email"
              placeholder="EMAIL ADDRESS"
              aria-label={m.footer_newsletter_email_aria()}
              required
            />
            <Button
              type="submit"
              variant="ghost"
              size="icon-lg"
              class="lab-drawer__email-submit"
              aria-label={m.footer_newsletter_submit_aria()}
            >
              <span
                class={email.trim().length > 0 ? "lab-drawer__submit-arrow" : ""}
                aria-hidden="true"
              ></span>
            </Button>
          </label>
        </form>
      </section>
      <section class="lab-drawer__contact" aria-labelledby="lab-drawer-contact">
        <span class="lab-drawer__eyebrow">{m.lab_nav_contact()}</span>
        <h3 id="lab-drawer-contact" class="sr-only">{m.lab_contact_prompt()}</h3>
        <Link variant="secondary" href="mailto:hello@mulverse.com">HELLO@MULVERSE.COM</Link>
      </section>
    </div>

    <footer class="lab-drawer__bottom">
      <span class="lab-drawer__copyright">©{time.getFullYear()}</span>
      <div class="lab-drawer__division">
        <span>THE R&amp;D DIVISION</span>
        <span>OF CREATIVE STUDIO <b>↗ MULVERSE</b></span>
      </div>
      <div class="lab-drawer__status">
        <time datetime={time.toISOString()}>
          {time.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}
        </time>
        <span>{time.getHours() < 5 ? "GOOD NIGHT" : time.getHours() < 12 ? "GOOD MORNING" : time.getHours() < 18 ? "GOOD AFTERNOON" : "GOOD NIGHT"}</span>
      </div>
      <span class="lab-drawer__l-mark" aria-hidden="true">M</span>
    </footer>
  </dialog>
</div>
