<script lang="ts">
import { afterNavigate } from "$app/navigation";
import { page } from "$app/state";
import type { App } from "@mulverse/catalog";
import { mulverse } from "@mulverse/content/company";
import { Button, Input, Link, prefersReducedMotion } from "@mulverse/ui";
import { ArrowDown } from "@mulverse/ui/icons";
import { onMount } from "svelte";
import BouncingLogos from "#lib/features/catalog/bouncing-logos.svelte";
import { getStorePolicyLinks } from "#lib/content/store-policies.js";
import { getLocalizedStoreHref, type StoreLocale } from "#lib/i18n.js";
import { pulseMascot } from "#lib/mascot.svelte.js";
import {
  refreshStoreScrollTriggers,
  scrollToElement,
  scrollToTop as scrollPageToTop,
} from "#lib/motion/scroll-manager.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  locale: StoreLocale;
  apps?: readonly App[];
  paused?: boolean;
  onSelectApp?: (app: App, originEl?: HTMLElement | null) => void;
};

type FooterLink = {
  title: string;
  href: string;
  external?: boolean;
};

let {
  locale,
  apps = (page.data.apps as readonly App[] | undefined) ?? [],
  paused = false,
  onSelectApp,
}: Props = $props();

const year = new Date().getFullYear();

const socialLinks: readonly FooterLink[] = mulverse.socialLinks
  .filter((link) => link.name !== "Website")
  .map((link) => ({
    title: link.name,
    href: link.url,
    external: true,
  }));

const sitemapLinks = $derived<FooterLink[]>([
  { title: m.store_nav_store({}, { locale }), href: "/" },
  { title: m.store_nav_apps({}, { locale }), href: "/catalog" },
  {
    title: m.store_nav_main_site({}, { locale }),
    href: "https://www.mulverse.com",
    external: true,
  },
  {
    title: m.store_footer_labs({}, { locale }),
    href: "https://labs.mulverse.com/",
    external: true,
  },
]);
const policyLinks = $derived(getStorePolicyLinks(locale));

let preFooterRevealed = $state(false);
let newsletterStatus = $state<"idle" | "unavailable">("idle");
let siteFooterEl = $state<HTMLElement | null>(null);
let preFooterEl = $state<HTMLElement | null>(null);
let preFooterStageEl = $state<HTMLDivElement | null>(null);
let footerRevealEl = $state<HTMLElement | null>(null);
let footerScrollTriggerApi:
  | typeof import("gsap/ScrollTrigger").ScrollTrigger
  | null = null;

function submitNewsletter(event: SubmitEvent): void {
  event.preventDefault();
  newsletterStatus = "unavailable";
}

function clearNewsletterStatus(): void {
  newsletterStatus = "idle";
}

function scrollToTop(): void {
  pulseMascot(520);
  scrollPageToTop();
}

function scrollToContact(event: MouseEvent): void {
  event.preventDefault();
  pulseMascot(360);
  scrollToElement(siteFooterEl);
}

onMount(() => {
  if (prefersReducedMotion()) {
    preFooterRevealed = true;
    return;
  }

  let preObserver: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== "undefined" && preFooterEl) {
    preObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          preFooterRevealed = true;
          preObserver?.unobserve(entry.target);
        }
      },
      { threshold: 0.12 },
    );
    preObserver.observe(preFooterEl);
  } else {
    preFooterRevealed = true;
  }

  let resizeFrame = 0;
  let refreshFrame = 0;
  let lastDocHeight = document.documentElement.scrollHeight;
  let disposed = false;
  let gsapApi: typeof import("gsap").gsap | null = null;
  let ScrollTriggerApi:
    | typeof import("gsap/ScrollTrigger").ScrollTrigger
    | null = null;

  const scheduleRefresh = (): void => {
    if (disposed || refreshFrame || !ScrollTriggerApi) return;
    refreshFrame = window.requestAnimationFrame(() => {
      refreshFrame = 0;
      if (!disposed) {
        refreshStoreScrollTriggers();
      }
    });
  };

  const setupFooterReveal = (): void => {
    if (
      !gsapApi ||
      !ScrollTriggerApi ||
      !preFooterEl ||
      !preFooterStageEl ||
      !footerRevealEl ||
      !siteFooterEl
    ) {
      return;
    }
    const gsap = gsapApi;
    const ScrollTrigger = ScrollTriggerApi;
    const footerContent = siteFooterEl.querySelectorAll<HTMLElement>(
      "[data-footer-reveal]",
    );

    ScrollTrigger.getById("store-footer-pin")?.kill();
    ScrollTrigger.getById("store-footer-pre-drift")?.kill();
    ScrollTrigger.getById("store-footer-reveal")?.kill();
    gsap.set(preFooterStageEl, { clearProps: "transform,opacity,visibility" });
    gsap.set(footerRevealEl, { clearProps: "marginTop" });
    gsap.set(footerContent, { clearProps: "transform,opacity,visibility" });

    // Dwell on full-screen preFooter before #contact enters from the bottom
    gsap.set(footerRevealEl, {
      marginTop: window.innerWidth < 768 ? "28svh" : "45svh",
    });

    ScrollTrigger.create({
      id: "store-footer-pin",
      trigger: preFooterEl,
      start: "top top",
      endTrigger: footerRevealEl,
      end: "top top",
      pin: true,
      pinType: "transform",
      pinSpacing: false,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    });

    // Drift preFooter inner content back only as #contact glides over it
    const driftTimeline = gsap.timeline({ paused: true }).to(preFooterStageEl, {
      scale: 0.88,
      rotation: () => (document.documentElement.dir === "rtl" ? 2.5 : -2.5),
      autoAlpha: 0.32,
      ease: "none",
    });

    ScrollTrigger.create({
      id: "store-footer-pre-drift",
      trigger: footerRevealEl,
      start: "top bottom",
      end: "top top",
      scrub: true,
      invalidateOnRefresh: true,
      animation: driftTimeline,
    });

    const revealTimeline = gsap.timeline({ paused: true }).fromTo(
      footerContent,
      { y: 32, autoAlpha: 0 },
      {
        y: 0,
        autoAlpha: 1,
        duration: 0.45,
        ease: "power2.out",
        stagger: 0.08,
      },
    );

    ScrollTrigger.create({
      id: "store-footer-reveal",
      trigger: footerRevealEl,
      start: "top 88%",
      end: "top 22%",
      scrub: true,
      invalidateOnRefresh: true,
      animation: revealTimeline,
    });

    refreshStoreScrollTriggers();
  };

  const handleResize = (): void => {
    if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
    resizeFrame = window.requestAnimationFrame(() => {
      resizeFrame = 0;
      setupFooterReveal();
    });
  };

  void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
    ([{ gsap }, { ScrollTrigger }]) => {
      if (disposed) return;
      gsapApi = gsap;
      ScrollTriggerApi = ScrollTrigger;
      footerScrollTriggerApi = ScrollTrigger;
      gsap.registerPlugin(ScrollTrigger);
      setupFooterReveal();
      void document.fonts.ready.then(() => {
        if (!disposed) setupFooterReveal();
      });
    },
  );
  window.addEventListener("resize", handleResize, { passive: true });

  let bodyResizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== "undefined") {
    bodyResizeObserver = new ResizeObserver(() => {
      const nextHeight = document.documentElement.scrollHeight;
      if (Math.abs(nextHeight - lastDocHeight) > 4) {
        lastDocHeight = nextHeight;
        scheduleRefresh();
      }
    });
    bodyResizeObserver.observe(document.body);
  }

  return () => {
    disposed = true;
    preObserver?.disconnect();
    bodyResizeObserver?.disconnect();
    window.removeEventListener("resize", handleResize);
    if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
    if (refreshFrame) window.cancelAnimationFrame(refreshFrame);
    ScrollTriggerApi?.getById("store-footer-pin")?.kill();
    ScrollTriggerApi?.getById("store-footer-pre-drift")?.kill();
    ScrollTriggerApi?.getById("store-footer-reveal")?.kill();
    if (gsapApi && preFooterStageEl) {
      gsapApi.set(preFooterStageEl, {
        clearProps: "transform,opacity,visibility",
      });
    }
    if (gsapApi && footerRevealEl) {
      gsapApi.set(footerRevealEl, { clearProps: "marginTop" });
    }
    if (gsapApi && siteFooterEl) {
      const footerContent = siteFooterEl.querySelectorAll<HTMLElement>(
        "[data-footer-reveal]",
      );
      gsapApi.set(footerContent, {
        clearProps: "transform,opacity,visibility",
      });
    }
  };
});

afterNavigate(() => {
  window.requestAnimationFrame(() => {
    footerScrollTriggerApi?.refresh();
  });
});
</script>

<section
	bind:this={preFooterEl}
	class="store-prefooter"
	data-revealed={preFooterRevealed ? "true" : "false"}
	aria-labelledby="store-prefooter-title"
>
	<div class="store-prefooter-stage" bind:this={preFooterStageEl}>
		<div class="pre-footer-copy">
			<div class="pre-footer-top-bar">
				<span class="pre-footer-plus" aria-hidden="true">+</span>
				<p class="pre-footer-eyebrow">{m.store_prefooter_prompt({}, { locale })}</p>
				<span class="pre-footer-plus" aria-hidden="true">+</span>
			</div>

			<div id="store-prefooter-title" class="pre-footer-headline">
				<span class="pre-footer-line">
					<h2>{m.store_prefooter_line_one({}, { locale })}</h2>
				</span>
				<span class="pre-footer-line">
					<h2>{m.store_prefooter_line_two({}, { locale })}</h2>
				</span>
			</div>

			<div class="pre-footer-bottom-bar">
				<div class="pre-footer-crosshairs" aria-hidden="true">
					<span class="pre-footer-plus">+</span>
					<span class="pre-footer-plus">+</span>
					<span class="pre-footer-plus">+</span>
				</div>
				<div class="pre-footer-cta">
					<Button
						href="#contact"
						variant="default"
						size="lg"
						class="gap-2.5"
						onclick={scrollToContact}
					>
						<span>{`${m.footer_keep_scrolling_line_one({}, { locale })} ${m.footer_keep_scrolling_line_two({}, { locale })}`}</span>
						<ArrowDown class="size-4" aria-hidden="true" />
					</Button>
				</div>
			</div>
		</div>

		<BouncingLogos {apps} {locale} {paused} {onSelectApp} />
	</div>
</section>

<footer class="footer-reveal" bind:this={footerRevealEl}>
	<section id="contact" class="app-footer" bind:this={siteFooterEl} role="contentinfo">
		<div class="footer-company" data-footer-reveal>
			<p class="footer-company-name">{mulverse.name}</p>
			<p>{m.company_category({}, { locale })}</p>
			<p>{m.company_tagline({}, { locale })}</p>
			<nav class="footer-sitemap" aria-label={m.footer_sitemap({}, { locale })}>
				{#each sitemapLinks as link (link.href)}
					<Link
						class="footer-link"
						variant="secondary"
						href={link.external ? link.href : getLocalizedStoreHref(link.href, locale)}
						aria-label={m.nav_go_to({ label: link.title }, { locale })}
						target={link.external ? "_blank" : undefined}
						rel={link.external ? "noopener noreferrer" : undefined}
					>
						{link.title}
					</Link>
				{/each}
			</nav>
			<nav class="footer-sitemap footer-policies" aria-label={m.store_footer_policies({}, { locale })}>
				{#each policyLinks as link (link.href)}
					<Link
						class="footer-link"
						variant="secondary"
						href={getLocalizedStoreHref(link.href, locale)}
						aria-label={m.nav_go_to({ label: link.title }, { locale })}
					>
						{link.title}
					</Link>
				{/each}
			</nav>
		</div>

		<div class="footer-contacts" data-footer-reveal>
			<nav class="footer-socials" aria-label={m.footer_follow_mulverse({}, { locale })}>
				{#each socialLinks as link (link.title)}
					<Link
						class="footer-link"
						variant="secondary"
						href={link.href}
						aria-label={link.title === "Discord"
							? m.footer_discord_aria({}, { locale })
							: m.nav_follow_on({ label: link.title }, { locale })}
						target="_blank"
						rel="noopener noreferrer"
					>
						{link.title}
					</Link>
				{/each}
			</nav>

			<div class="footer-contact-groups">
				<div class="footer-contact-group">
					<h2>{m.footer_general_enquiries({}, { locale })}</h2>
					<Link
						class="footer-contact-link"
						variant="secondary"
						href={`mailto:${mulverse.contact.generalEmail}`}
						aria-label={m.footer_general_email_aria({}, { locale })}
						dir="ltr"
					>
						{mulverse.contact.generalEmail}
					</Link>
				</div>
				<div class="footer-contact-group">
					<h2>{m.footer_new_business({}, { locale })}</h2>
					<Link
						class="footer-contact-link"
						variant="secondary"
						href={`mailto:${mulverse.contact.businessEmail}`}
						aria-label={m.footer_business_email_aria({}, { locale })}
						dir="ltr"
					>
						{mulverse.contact.businessEmail}
					</Link>
				</div>
			</div>
		</div>

		<section class="footer-newsletter" aria-labelledby="footer-newsletter-title" data-footer-reveal>
			<h2 id="footer-newsletter-title">{m.footer_newsletter_title({}, { locale })}</h2>
			<form class="newsletter-form" aria-labelledby="footer-newsletter-title" onsubmit={submitNewsletter}>
				<Input
					class="newsletter-input"
					id="footer-newsletter-email"
					name="email"
					type="email"
					dir="ltr"
					autocomplete="email"
					placeholder={m.footer_newsletter_placeholder({}, { locale })}
					aria-label={m.footer_newsletter_email_aria({}, { locale })}
					aria-describedby="footer-newsletter-status"
					required
					oninput={clearNewsletterStatus}
				/>
				<Button
					class="newsletter-submit"
					variant="ghost"
					size="icon"
					type="submit"
					aria-label={m.footer_newsletter_submit_aria({}, { locale })}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M4.5 12h15m-6-6 6 6-6 6" />
					</svg>
				</Button>
			</form>
			<p id="footer-newsletter-status" class="newsletter-status" role="status" aria-live="polite">
				{newsletterStatus === "unavailable"
					? m.footer_newsletter_not_connected({}, { locale })
					: ""}
			</p>
		</section>

		<div class="footer-bottom" data-footer-reveal>
			<p class="footer-meta copyright">
				<span dir="ltr">© {year} {mulverse.name}</span>
				<span aria-hidden="true">·</span>
				{m.footer_all_rights_reserved({}, { locale })}
			</p>
			<Link
				class="footer-meta footer-lab"
				variant="muted"
				href="https://labs.mulverse.com/"
				target="_blank"
				rel="noopener noreferrer"
			>
				{m.footer_lab_link({}, { locale })}
			</Link>
			<Link
				class="footer-meta footer-credit"
				variant="muted"
				href="https://www.mulverse.com/"
				target="_blank"
				rel="noopener noreferrer"
			>
				{m.footer_built_by({}, { locale })}
			</Link>
			<Button
				class="back-to-top"
				variant="default"
				size="icon-lg"
				type="button"
				aria-label={m.footer_go_top_aria({}, { locale })}
				onclick={scrollToTop}
			>
				<svg viewBox="0 0 26 27" aria-hidden="true">
					<path d="M23.2338 12.28L14.7538 20.8V0.239998H11.3538V20.76L2.87375 12.28L0.59375 14.56L13.0738 27L25.5138 14.56L23.2338 12.28Z" />
				</svg>
				<span class="ball" aria-hidden="true"></span>
			</Button>
		</div>
	</section>
</footer>

<style>
	.store-prefooter {
		position: relative;
		z-index: 2;
		width: 100%;
		height: 100svh;
		min-height: 100svh;
		overflow: hidden;
		margin: 0;
		padding: 0;
		background: var(--canvas);
		color: var(--foreground);
	}

	.store-prefooter-stage {
		position: relative;
		width: 100%;
		height: 100%;
		transform-origin: center top;
		will-change: transform, opacity;
	}

	.pre-footer-copy {
		position: relative;
		z-index: 4;
		height: 100%;
		padding-inline: var(--layout-margin);
		padding-block: clamp(5.5rem, 12svh, 8.5rem) clamp(2rem, 5svh, 3.5rem);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: space-between;
		pointer-events: none;
		text-align: center;
		opacity: 0;
		transform: translate3d(0, 18px, 0);
		transition:
			opacity 620ms var(--ease-emphasized),
			transform 620ms var(--ease-emphasized);
	}

	.store-prefooter[data-revealed="true"] .pre-footer-copy {
		opacity: 1;
		transform: translate3d(0, 0, 0);
	}

	.pre-footer-top-bar {
		display: flex;
		width: min(100%, 62rem);
		align-items: center;
		justify-content: space-between;
		gap: 1.5rem;
	}

	.pre-footer-plus {
		font-size: clamp(1rem, 1.4vw, 1.35rem);
		font-weight: var(--font-weight-regular);
		line-height: 1;
		opacity: 0.8;
		user-select: none;
	}

	.pre-footer-eyebrow {
		margin: 0;
		font-size: clamp(0.6875rem, 0.9vw, 0.875rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: 0.14em;
		text-transform: uppercase;
		line-height: 1.4;
		opacity: 0.92;
	}

	:global(html[dir="rtl"]) .pre-footer-eyebrow {
		letter-spacing: 0.02em;
	}

	.pre-footer-headline {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: clamp(0.15em, 0.5vw, 0.35em);
		color: inherit;
	}

	.pre-footer-line {
		display: inline-block;
	}

	.pre-footer-copy h2 {
		margin: 0;
		font-size: clamp(3.5rem, 10vw, 11rem);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-display);
		line-height: 1.04;
	}

	:global(html[dir="rtl"]) .pre-footer-copy h2 {
		letter-spacing: 0;
		line-height: 1.15;
	}

	.pre-footer-bottom-bar {
		position: relative;
		display: flex;
		width: min(100%, 62rem);
		flex-direction: column;
		align-items: center;
		gap: clamp(1rem, 2.2svh, 1.5rem);
	}

	.pre-footer-crosshairs {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: space-between;
	}

	.pre-footer-cta {
		pointer-events: auto;
	}

	.footer-reveal {
		position: relative;
		z-index: 5;
		width: 100%;
		overflow: hidden;
		border-radius: 0;
		background: var(--canvas);
		color: var(--foreground);
		box-shadow: none;
	}

	.app-footer {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-columns: repeat(var(--layout-columns-count), minmax(0, 1fr));
		gap: var(--layout-column-gap);
		grid-template-rows: 1fr auto;
		min-height: 100svh;
		padding-inline: var(--layout-margin);
		padding-block: clamp(5rem, 23svh, 13rem) clamp(1.5rem, 4svh, 3rem);
		box-shadow: none;
		background: var(--canvas);
		color: var(--foreground);
	}

	.footer-company,
	.footer-contacts,
	.footer-contact-groups,
	.footer-socials,
	.footer-newsletter {
		display: flex;
		flex-direction: column;
	}

	.footer-company {
		grid-column: 1 / 5;
		gap: 0.35em;
		font-size: var(--text-body);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-copy);
	}

	.footer-company p {
		margin: 0;
	}

	.footer-company-name {
		font-weight: var(--font-weight-semibold);
	}

	.footer-sitemap {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: calc(var(--layout-column-gap) * 0.35);
		margin-block-start: calc(var(--layout-column-gap) * 1.5);
	}

	.footer-contacts {
		grid-column: 5 / 9;
	}

	.footer-socials {
		gap: calc(var(--layout-column-gap) * 0.4);
		font-size: var(--text-body);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-copy);
	}

	:global(.footer-link) {
		position: relative;
		display: inline-flex;
		width: fit-content;
		gap: 0;
		border-radius: 0;
		color: var(--foreground);
		font-size: inherit;
		font-weight: inherit;
		text-decoration: none;
		transition:
			color var(--duration-normal) var(--ease-standard),
			transform var(--duration-normal) var(--ease-standard);
	}

	:global(.footer-link:hover) {
		color: var(--muted-foreground);
		transform: translateX(calc(var(--inline-direction) * 0.2em));
		text-decoration: none;
	}

	.footer-contact-groups {
		gap: clamp(2.5rem, 5vw, 5rem);
		margin-block-start: clamp(3.5rem, 7vw, 6rem);
	}

	.footer-contact-group h2 {
		margin: 0 0 0.25em;
		font-size: inherit;
		font-weight: var(--font-weight-semibold);
		line-height: var(--leading-copy);
	}

	:global(.footer-contact-link) {
		gap: 0;
		border-radius: 0;
		color: var(--foreground);
		font: inherit;
		text-decoration: none;
		transition:
			color var(--duration-normal) var(--ease-standard),
			transform var(--duration-normal) var(--ease-standard);
	}

	:global(.footer-contact-link:hover) {
		color: var(--muted-foreground);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.footer-newsletter {
		grid-column: 9 / 17;
		align-self: start;
		gap: clamp(1.5rem, 3vw, 2.5rem);
		padding: 0;
		border-radius: 0;
		background: transparent;
		box-shadow: none;
	}

	.footer-newsletter h2 {
		max-width: 12ch;
		margin: 0;
		font-size: var(--text-heading);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-heading);
		line-height: var(--leading-heading);
	}

	.newsletter-form {
		display: flex;
		width: 100%;
		min-height: clamp(3.75rem, 4.5vw, 5.25rem);
		align-items: center;
		gap: var(--layout-column-gap);
		padding-inline: clamp(1rem, 1.5vw, 1.5rem);
		border-radius: calc(var(--radius) * 1.5);
		background: var(--secondary);
		transition:
			background-color var(--duration-normal) var(--ease-standard),
			box-shadow var(--duration-normal) var(--ease-standard);
	}

	.newsletter-form:focus-within {
		box-shadow: 0 0 0 2px var(--ring);
	}

	.newsletter-form :global(.newsletter-input) {
		width: 100%;
		min-width: 0;
		border: 0;
		border-radius: 0;
		outline: 0;
		background: transparent;
		color: var(--foreground);
		font: inherit;
		font-size: var(--text-body);
		padding: 0;
		box-shadow: none;
		text-align: start;
	}

	:global(html[dir='rtl']) .newsletter-form :global(.newsletter-input) {
		text-align: end;
	}

	.newsletter-form :global(.newsletter-input:focus-visible) {
		box-shadow: none;
	}

	.newsletter-form :global(.newsletter-input::placeholder) {
		color: var(--muted-foreground);
		opacity: 0.65;
	}

	.newsletter-form :global(.newsletter-submit) {
		display: grid;
		width: clamp(2.5rem, 3vw, 3rem);
		height: auto;
		min-height: 0;
		aspect-ratio: 1;
		flex: 0 0 auto;
		place-items: center;
		border: 0;
		border-radius: 50%;
		padding: 0;
		background: transparent;
		color: var(--foreground);
		transition:
			background-color var(--duration-normal) var(--ease-standard),
			transform var(--duration-normal) var(--ease-standard);
	}

	.newsletter-form :global(.newsletter-submit:hover) {
		background: color-mix(in srgb, var(--foreground) 8%, transparent);
		transform: translateX(calc(var(--inline-direction) * 0.15em));
	}

	.newsletter-form :global(.newsletter-submit svg) {
		width: 1.4em;
		height: 1.4em;
		flex: 0 0 auto;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.6;
		transform: scaleX(var(--inline-direction));
	}

	.newsletter-status {
		margin: calc(var(--layout-column-gap) * -1.5) 0 0;
		color: var(--muted-foreground);
		font-size: var(--text-body);
		line-height: var(--leading-copy);
	}

	.newsletter-status:empty {
		display: none;
	}

	.footer-bottom {
		grid-column: 1 / -1;
		display: grid;
		grid-template-columns: repeat(var(--layout-columns-count), minmax(0, 1fr));
		align-items: center;
		gap: var(--layout-column-gap);
		padding-top: clamp(4rem, 12svh, 8rem);
	}

	.footer-meta {
		min-width: 0;
		margin: 0;
		color: var(--foreground);
		font-size: var(--text-body);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-copy);
	}

	.copyright {
		grid-column: 1 / 7;
	}

	:global(.footer-lab) {
		min-width: 0;
		grid-column: 7 / 11;
		gap: 0;
		border-radius: 0;
		color: var(--foreground);
		font-size: var(--text-body);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-copy);
		text-decoration: none;
		margin: 0;
	}

	:global(.footer-lab:hover) {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	:global(.footer-credit) {
		min-width: 0;
		grid-column: 11 / 15;
		gap: 0;
		border-radius: 0;
		color: var(--foreground);
		font-size: var(--text-body);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-copy);
		text-decoration: none;
		margin: 0;
	}

	:global(.footer-credit:hover) {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	:global(.back-to-top) {
		--fillColor: var(--primary);
		position: relative;
		grid-column: 15 / 17;
		align-self: end;
		justify-self: end;
		display: grid;
		width: clamp(3rem, 4vw, 4rem);
		height: auto;
		aspect-ratio: 1;
		place-items: center;
		margin: 0;
		padding: 0;
		overflow: hidden;
		border: 0;
		border-radius: 50%;
		background: var(--foreground);
		color: var(--background);
		cursor: pointer;
		transition: color var(--duration-normal) var(--ease-standard);
	}

	:global(.back-to-top:hover) {
		background: var(--foreground);
		color: var(--primary-foreground);
	}

	:global(.back-to-top > svg) {
		position: absolute;
		z-index: 2;
		width: 38%;
		height: 38%;
		fill: currentColor;
		transform: rotate(180deg);
	}

	:global(.back-to-top > .ball) {
		position: absolute;
		z-index: 1;
		display: block;
		top: 50%;
		left: 50%;
		width: 0;
		height: 0;
		border-radius: 50%;
		background: var(--fillColor);
		transform: translate(-50%, -50%);
		transition:
			width var(--duration-slow) var(--ease-emphasized),
			height var(--duration-slow) var(--ease-emphasized);
	}

	:global(.back-to-top:hover > .ball),
	:global(.back-to-top:focus-visible > .ball) {
		width: 140%;
		height: 140%;
	}

	@media (prefers-reduced-motion: reduce) {
		.pre-footer-copy {
			opacity: 1;
			transform: none;
			transition: none;
		}

		:global(.back-to-top > .ball) {
			display: none;
		}
	}

	@media (max-width: 811px) {
		.store-prefooter {
			height: 100svh;
			min-height: 100svh;
		}

		.pre-footer-copy {
			min-height: 100svh;
			padding-block: 5rem 2.25rem;
		}

		.pre-footer-copy h2 {
			font-size: clamp(2.75rem, 13vw, 4.75rem);
		}

		.app-footer {
			grid-template-rows: auto;
			min-height: auto;
			padding-block: clamp(5rem, 12vw, 6rem) clamp(1.5rem, 6vw, 3rem);
		}

		.footer-company {
			grid-column: 1 / 3;
			font-size: var(--text-lead);
		}

		.footer-sitemap {
			gap: calc(var(--layout-column-gap) * 0.35);
			margin-block-start: calc(var(--layout-column-gap) * 1.25);
		}

		.footer-contacts {
			grid-column: 3 / 7;
		}

		.footer-socials {
			gap: calc(var(--layout-column-gap) * 0.3);
			font-size: var(--text-lead);
		}

		.footer-contact-groups {
			gap: clamp(1.5rem, 6vw, 2.5rem);
			margin-block-start: clamp(2.5rem, 10vw, 4rem);
		}

		.footer-contact-group h2,
		:global(.footer-contact-link) {
			font-size: var(--text-lead);
		}

		.footer-meta {
			font-size: var(--text-lead);
		}

		.footer-newsletter {
			grid-column: 1 / 7;
			gap: clamp(1.25rem, 5vw, 2rem);
			margin-block-start: clamp(3rem, 12vw, 5rem);
		}

		.footer-newsletter h2 {
			max-width: 13ch;
			font-size: var(--text-heading);
		}

		.newsletter-form {
			min-height: 3.75rem;
			padding-inline: 1rem;
			border-radius: var(--radius);
		}

		.newsletter-form :global(.newsletter-input) {
			font-size: var(--text-lead);
		}

		.newsletter-form :global(.newsletter-submit) {
			width: 2.5rem;
		}

		.footer-bottom {
			grid-template-columns: repeat(var(--layout-columns-count), minmax(0, 1fr));
			gap: calc(var(--layout-column-gap) * 0.75);
			margin-block-start: clamp(3.5rem, 14vw, 6rem);
			padding-top: 0;
		}

		.copyright {
			grid-column: 1 / 6;
		}

		:global(.footer-lab) {
			grid-column: 1 / 4;
		}

		:global(.footer-credit) {
			grid-column: 4 / 6;
		}

		:global(.back-to-top) {
			grid-column: 6 / 7;
			grid-row: 3;
			width: clamp(3rem, 10vw, 4rem);
		}
	}
</style>
