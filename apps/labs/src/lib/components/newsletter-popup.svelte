<script lang="ts">
import { Button } from "@mulverse/ui/components/ui/button";
import { Input } from "@mulverse/ui/components/ui/input";
import { getContext } from "svelte";
import { fly } from "svelte/transition";
import { m } from "#lib/paraglide/messages.js";
import { subscribeLabNewsletter } from "#lib/api/platform.js";
import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";

type Props = {
  visible: boolean;
  onClose: () => void;
};

let { visible, onClose }: Props = $props();
const labs = getContext<LabsContext>(LABS_CONTEXT);
let email = $state("");
let newsletterState = $state<"idle" | "submitting" | "success" | "error">("idle");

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
  if (newsletterState === "submitting") return m.footer_newsletter_submitting();
  if (newsletterState === "success") return m.footer_newsletter_success();
  if (newsletterState === "error") return m.footer_newsletter_error();
  return "";
});

async function submitNewsletter(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  const trimmed = email.trim();
  if (!trimmed || newsletterState === "submitting") return;

  newsletterState = "submitting";
  const res = await subscribeLabNewsletter(trimmed);
  if (res.ok) {
    newsletterState = "success";
    email = "";
  } else {
    newsletterState = "error";
  }
}
</script>

{#if visible}
  <section
    class="fixed bottom-5 start-1/2 z-[80] w-[min(420px,calc(100vw-24px))] -translate-x-1/2 rtl:translate-x-1/2 max-[600px]:bottom-4"
    aria-labelledby="lab-newsletter-title"
  >
    <div
      class="relative rounded-none border border-black/15 bg-white p-3.5 text-black shadow-[0_18px_48px_rgb(0_0_0_/_28%)] max-[600px]:p-3"
      in:fly={{ y: 16, duration: 220 }}
      out:fly={{ y: 10, duration: 160 }}
    >
      <Button
        variant="ghost"
        size="icon"
        class="absolute top-2.5 end-2.5 h-6 w-6 rounded-none border-0 bg-transparent p-0 text-lg font-light text-black hover:bg-black/5"
        type="button"
        aria-label={closeLabel}
        onclick={onClose}
      >
        ×
      </Button>

      <h2 id="lab-newsletter-title" class="mb-2 pe-8 text-sm font-normal uppercase">
        {title}
        <span class="ms-1.5 text-[11px] font-normal tracking-normal text-black/70">{note}</span>
      </h2>

      <form
        class="grid h-10 grid-cols-[minmax(0,1fr)_32px] items-center gap-1 rounded-none bg-black p-1"
        onsubmit={submitNewsletter}
      >
        <Input
          class="!h-full !min-w-0 !rounded-none !border-0 !bg-transparent px-2 text-sm text-white !shadow-none !outline-none placeholder:text-white/60 focus:!shadow-none focus:!outline-none focus-visible:!shadow-none focus-visible:!outline-none"
          bind:value={email}
          type="email"
          placeholder={emailPlaceholder}
          aria-label={emailLabel}
          aria-describedby="lab-newsletter-status"
          autocomplete="email"
          required
          oninput={() => {
            if (newsletterState !== "idle") newsletterState = "idle";
          }}
        />
        <Button
          class="grid h-8 w-8 place-items-center rounded-none border-0 bg-white p-0 text-black hover:bg-white/90 disabled:opacity-50"
          type="submit"
          variant="ghost"
          size="icon"
          disabled={newsletterState === "submitting"}
          aria-label={submitLabel}
        >
          {#if email.length > 0}
            <svg
              class="h-3.5 w-3.5 rtl:-scale-x-100"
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
            <span class="h-1.5 w-1.5 bg-black" aria-hidden="true"></span>
          {/if}
        </Button>
      </form>

      <p
        id="lab-newsletter-status"
        class={`text-[11px] text-black/70 ${status ? "mt-2 min-h-4" : "m-0 min-h-0"}`}
        role="status"
        aria-live="polite"
      >
        {status}
      </p>
    </div>
  </section>
{/if}
