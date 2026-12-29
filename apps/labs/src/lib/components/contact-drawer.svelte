<script lang="ts">
import { mulverse } from "@mulverse/content/company";
import {
  ArrowRight,
  ArrowUpRight,
  Badge,
  Button,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  Input,
  Link,
  PixelGlyph,
  X,
} from "@mulverse/ui";
import { Logo } from "@mulverse/ui/components/ui/logo";
import { getContext, onMount } from "svelte";
import { subscribeLabNewsletter } from "#lib/api/platform.js";
import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  open: boolean;
  onClose: () => void;
};

let { open, onClose }: Props = $props();
const labs = getContext<LabsContext>(LABS_CONTEXT);
let email = $state("");
let subscribed = $state(false);
let submitting = $state(false);
let subscribeError = $state(false);
let time = $state(new Date());

const socialLinks = mulverse.socialLinks.filter(
  (link) => link.name !== "Website",
);
const closeLabel = $derived.by(() => {
  labs.locale.current;
  return m.lab_close_panel();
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
  if (submitting) return m.footer_newsletter_submitting();
  if (subscribed) return m.lab_newsletter_thank_you();
  if (subscribeError) return m.footer_newsletter_error();
  return m.lab_newsletter_subscribe();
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

async function handleSubmit(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  const trimmed = email.trim();
  if (!trimmed || submitting) return;

  submitting = true;
  subscribeError = false;
  const res = await subscribeLabNewsletter(trimmed);
  submitting = false;
  if (res.ok) {
    subscribed = true;
    email = "";
  } else {
    subscribeError = true;
  }
}

onMount(() => {
  const timer = window.setInterval(() => {
    time = new Date();
  }, 1000);
  return () => {
    window.clearInterval(timer);
  };
});
</script>

<Drawer
  {open}
  direction="bottom"
  onOpenChange={(nextOpen) => {
    if (!nextOpen) onClose();
  }}
>
  <DrawerContent
    class="!mt-0 h-[89svh] !max-h-[89svh] rounded-none !border-0 bg-background text-foreground shadow-none [&>div:first-child]:hidden"
  >
    <div
      class="relative flex h-full flex-col justify-between overflow-x-hidden overflow-y-auto overscroll-contain px-[clamp(1.25rem,4.5vw,4.75rem)] pt-[clamp(1.5rem,4.5vw,4.5rem)] pb-[clamp(1.25rem,3vw,2.75rem)] scrollbar-none"
    >
      <!-- Single unified close button (anchored at top-end, zero row height reserved) -->
      <DrawerClose>
        {#snippet child({ props })}
          <Button
            {...props}
            variant="ghost"
            size="icon"
            class="absolute end-[clamp(1.25rem,4.5vw,4.75rem)] top-[clamp(1.5rem,4.5vw,4.5rem)] z-10 size-8 rounded-none text-foreground hover:bg-transparent hover:opacity-65"
            aria-label={closeLabel}
          >
            <X class="size-5" />
          </Button>
        {/snippet}
      </DrawerClose>

      <!-- Main 3-column layout -->
      <div class="grid grid-cols-1 gap-y-8 md:grid-cols-12 md:gap-x-4 md:gap-y-12">
        <div class="md:col-span-3 md:pt-8">
          <Link
            variant="secondary"
            class="inline-flex items-center gap-2 text-[clamp(1.1rem,1.25vw,1.35rem)] leading-none font-semibold tracking-[0.04em] text-foreground no-underline hover:text-foreground hover:no-underline [direction:ltr]"
            href="/"
          >
            <span>MULVERSE</span>
            <span class="font-normal text-muted-foreground">:</span>
            <PixelGlyph value="LABS" class="h-[0.72em] w-auto text-foreground" />
          </Link>
        </div>

        <!-- Middle column: Labs Area + Newsletter -->
        <div class="flex flex-col gap-10 md:col-span-6 md:gap-14">
          <section aria-labelledby="lab-drawer-title">
            <span class="mb-4 block text-[11px] font-medium tracking-[0.16em] text-foreground/65 uppercase">
              {sectionLabel}
            </span>
            <DrawerTitle
              id="lab-drawer-title"
              class="m-0 text-[clamp(1.85rem,2.2vw,2.5rem)] leading-[1.06] font-medium tracking-[-0.03em] text-foreground uppercase rtl:tracking-normal"
            >
              {#each experiments as item (item)}
                <span class="block">{item}</span>
              {/each}
            </DrawerTitle>
          </section>

          <section aria-labelledby="lab-drawer-newsletter">
            <span class="mb-4 block text-[11px] font-medium tracking-[0.16em] text-foreground/65 uppercase">
              {newsletterLabel}
            </span>
            <form class="flex flex-col" onsubmit={handleSubmit}>
              <span id="lab-drawer-newsletter" class="mb-3.5 block text-[1.05rem] font-medium md:text-[1.15rem]">
                <span class="uppercase">{newsletterStatus}</span>
                {#if !subscribed}
                  <small class="ms-1.5 text-[0.75rem] font-normal text-foreground/70 uppercase">
                    ({newsletterNote})
                  </small>
                {/if}
              </span>
              <label class="grid h-14 w-[min(100%,460px)] grid-cols-[minmax(0,1fr)_56px] items-center rounded-[10px] border border-foreground/80 transition-colors focus-within:border-foreground md:h-16 md:grid-cols-[minmax(0,1fr)_64px]">
                <span class="sr-only">{emailLabel}</span>
                <Input
                  class="h-full w-full rounded-[9px] border-0 bg-transparent px-4 py-0 text-base text-foreground shadow-none outline-none placeholder:text-foreground/55 placeholder:uppercase focus-visible:outline-none focus-visible:ring-0 md:text-lg"
                  bind:value={email}
                  type="email"
                  placeholder={emailPlaceholder}
                  aria-label={emailLabel}
                  required
                />
                <Button
                  class="mx-auto grid size-9 place-items-center rounded-full bg-foreground p-0 text-background transition-transform hover:scale-105 hover:bg-foreground md:size-10"
                  type="submit"
                  variant="ghost"
                  size="icon"
                  aria-label={submitLabel}
                >
                  {#if email.trim().length > 0}
                    <ArrowRight class="size-4 rtl:-scale-x-100" />
                  {:else}
                    <span class="size-2 rounded-full bg-background" aria-hidden="true"></span>
                  {/if}
                </Button>
              </label>
            </form>
          </section>
        </div>

        <!-- Right column: Follow + Contact -->
        <div class="flex flex-col justify-between gap-10 md:col-span-3 md:pe-10">
          <nav class="flex flex-col items-start gap-2.5" aria-label={followMulverseLabel}>
            <span class="mb-2 block text-[11px] font-medium tracking-[0.16em] text-foreground/65 uppercase">
              {followLabel}
            </span>
            {#each socialLinks as link (link.name)}
              <Link
                variant="secondary"
                class="inline-flex items-center text-sm leading-none font-medium tracking-[0.02em] text-foreground uppercase no-underline hover:text-foreground hover:no-underline hover:opacity-65 md:text-[1rem]"
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.name}
              </Link>
            {/each}
          </nav>

          <section class="flex flex-col items-start gap-2.5" aria-labelledby="lab-drawer-contact">
            <span class="mb-1 block text-[11px] font-medium tracking-[0.16em] text-foreground/65 uppercase">
              {contactLabel}
            </span>
            <h3 id="lab-drawer-contact" class="sr-only">{contactPrompt}</h3>
            <Link
              variant="secondary"
              class="inline-flex items-center text-sm leading-none font-medium text-foreground uppercase no-underline hover:text-foreground hover:no-underline hover:opacity-65 md:text-[1rem]"
              href="mailto:hello@mulverse.com"
            >
              HELLO@MULVERSE.COM
            </Link>
          </section>
        </div>
      </div>

      <!-- Bottom bar -->
      <footer class="mt-8 grid grid-cols-1 items-end gap-y-5 border-t border-border/25 pt-5 md:mt-0 md:grid-cols-12 md:gap-x-4 md:border-t-0 md:pt-0">
        <span class="hidden self-end text-[clamp(2.25rem,3.6vw,3.4rem)] leading-[0.88] font-normal tracking-[-0.06em] md:col-span-3 md:block">
          ©{time.getFullYear()}
        </span>

        <div class="hidden flex-col gap-1 text-xs font-medium tracking-[0.02em] text-foreground uppercase md:col-span-6 md:flex md:text-[0.9rem]">
          <span>{divisionLabel}</span>
          <div class="flex items-center gap-3.5">
            <span>{studioLabel}</span>
            <svg
              class="h-3.5 w-28 shrink-0 overflow-hidden text-foreground/85"
              viewBox="0 0 120 12"
              fill="none"
              aria-hidden="true"
            >
              <path
                class="wave-path"
                d="M0 6 Q 6 1.2, 12 6 T 24 6 T 36 6 T 48 6 T 60 6 T 72 6 T 84 6 T 96 6 T 108 6 T 120 6 T 132 6 T 144 6 T 156 6 T 168 6"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linecap="round"
              />
            </svg>
            <Link
              variant="secondary"
              href="https://www.mulverse.com"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 text-foreground no-underline hover:text-foreground hover:no-underline hover:opacity-65"
            >
              <ArrowUpRight class="size-3.5 rtl:-scale-x-100" />
              <span>MULVERSE</span>
            </Link>
          </div>
        </div>

        <div class="flex items-center justify-between gap-4 md:col-span-3">
          <div class="flex items-center gap-3">
            <time
              class="text-sm tabular-nums [direction:ltr] md:text-[0.95rem]"
              datetime={time.toISOString()}
            >
              {time.toLocaleTimeString(labs.locale.current === "ar" ? "ar" : "en-GB", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
              })}
            </time>
            <Badge class="rounded-full bg-foreground px-2.5 py-1 text-[9px] font-medium tracking-[0.08em] text-background uppercase hover:bg-foreground">
              {greeting}
            </Badge>
          </div>

          <Logo class="hidden h-14 w-auto text-foreground md:block" aria-hidden="true" />
        </div>
      </footer>
    </div>
  </DrawerContent>
</Drawer>

<style>
  .wave-path {
    animation: wave-flow 1.1s linear infinite;
    will-change: transform;
  }

  @media (prefers-reduced-motion: reduce) {
    .wave-path {
      animation: none;
    }
  }

  @keyframes wave-flow {
    from {
      transform: translateX(0);
    }
    to {
      transform: translateX(-24px);
    }
  }
</style>
