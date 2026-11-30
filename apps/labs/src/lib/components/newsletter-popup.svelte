<script lang="ts">
  import { Button } from "@mulverse/ui/components/ui/button";
  import { Input } from "@mulverse/ui/components/ui/input";
  import { getContext } from "svelte";
  import { fly } from "svelte/transition";
  import { m } from "#lib/paraglide/messages.js";
  import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";

  type Props = {
    visible: boolean;
    onClose: () => void;
  };

  let { visible, onClose }: Props = $props();
  const labs = getContext<LabsContext>(LABS_CONTEXT);
  let email = $state("");
  let newsletterUnavailable = $state(false);

  const title = $derived.by(() => {
    labs.locale.current;
    return m.lab_newsletter_popup_title();
  });
  const closeLabel = $derived.by(() => {
    labs.locale.current;
    return m.lab_close_panel();
  });
  const note = $derived.by(() => {
    labs.locale.current;
    return m.lab_newsletter_popup_note();
  });
  const emailPlaceholder = $derived.by(() => {
    labs.locale.current;
    return m.footer_newsletter_placeholder();
  });
  const emailLabel = $derived.by(() => {
    labs.locale.current;
    return m.footer_newsletter_email_aria();
  });
  const submitLabel = $derived.by(() => {
    labs.locale.current;
    return m.footer_newsletter_submit_aria();
  });
  const status = $derived.by(() => {
    labs.locale.current;
    return newsletterUnavailable ? m.footer_newsletter_not_connected() : "";
  });

  function submitNewsletter(event: SubmitEvent): void {
    event.preventDefault();
    newsletterUnavailable = true;
  }
</script>

{#if visible}
  <section
  class="fixed bottom-[11.3vh] start-1/2 z-[80] w-[min(560px,calc(100vw-32px))] -translate-x-1/2 rtl:translate-x-1/2 max-[600px]:bottom-6"
    aria-labelledby="lab-newsletter-title"
  >
    <div
    class="relative rounded-[22px] bg-white px-6 pt-8 pb-6 text-black shadow-[0_20px_80px_rgb(0_0_0_/_35%)] max-[600px]:px-4 max-[600px]:pt-6 max-[600px]:pb-5"
      in:fly={{ y: 20, duration: 260 }}
      out:fly={{ y: 12, duration: 180 }}
    >
      <Button
        variant="ghost"
        size="icon"
        class="absolute top-4 end-4 h-8 w-8 border-0 bg-transparent p-0 text-2xl font-light text-black hover:bg-black/5"
        type="button"
        aria-label={closeLabel}
        onclick={onClose}
      >
        ×
      </Button>

      <h2 id="lab-newsletter-title" class="mb-3 pe-10 text-lg font-normal uppercase">
        {title}
        <span class="ms-2 text-xs font-normal tracking-normal text-black/70">{note}</span>
      </h2>

      <form class="grid h-14 grid-cols-[minmax(0,1fr)_64px] items-center rounded-[9px] bg-black p-2 max-[600px]:h-12 max-[600px]:grid-cols-[minmax(0,1fr)_48px]" onsubmit={submitNewsletter}>
        <Input
          class="!h-full !min-w-0 !border-0 !bg-transparent px-3 text-lg text-white !shadow-none !outline-none placeholder:text-white/60 focus:!shadow-none focus:!outline-none focus-visible:!shadow-none focus-visible:!outline-none max-[600px]:text-base"
          bind:value={email}
          type="email"
          placeholder={emailPlaceholder}
          aria-label={emailLabel}
          aria-describedby="lab-newsletter-status"
          autocomplete="email"
          required
          oninput={() => (newsletterUnavailable = false)}
        />
        <Button
          class="mx-auto grid h-10 w-10 place-items-center rounded-full border-0 bg-white p-0 text-black hover:bg-white/90 max-[600px]:h-9 max-[600px]:w-9"
          type="submit"
          variant="ghost"
          size="icon-lg"
          aria-label={submitLabel}
        >
          {#if email.length > 0}
            <svg
              class="h-4 w-4 rtl:-scale-x-100"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="m22 2-7 20-4-9-9-4Z" />
              <path d="M22 2 11 13" />
            </svg>
          {:else}
            <span class="h-2 w-2 rounded-full bg-black" aria-hidden="true"></span>
          {/if}
        </Button>
      </form>

      <p
        id="lab-newsletter-status"
        class={`text-xs text-black/70 ${status ? "mt-3 min-h-5" : "min-h-0"}`}
        role="status"
        aria-live="polite"
      >
        {status}
      </p>
    </div>
  </section>
{/if}
