<script lang="ts">
import { page } from "$app/state";
import { goto } from "$app/navigation";
import { onMount } from "svelte";
import { mulverse } from "@mulverse/content/company";
import { Button, Input, Link, prefersReducedMotion } from "@mulverse/ui";
import type Lenis from "lenis";
import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";
import { scrollToSection } from "#lib/motion/scroll-manager.js";
import { m } from "#lib/paraglide/messages.js";
import { revealWords } from "./motion.js";
import StickerCannon from "./sticker-cannon.svelte";

type Props = {
  lenis: Lenis | null;
};

type FooterLink = {
  title: string;
  href: string;
  hash?: string;
};

let { lenis }: Props = $props();
let preFooter: HTMLElement;
let preFooterStage: HTMLDivElement;
let footerReveal: HTMLElement;
let siteFooter: HTMLElement;
let newsletterStatus = $state<"idle" | "unavailable">("idle");

const sitemapLinks: FooterLink[] = [
  { title: m.nav_home(), href: "/" },
  { title: m.nav_products(), href: "/p" },
  { title: m.nav_about(), href: "/about" },
];

function handleFooterLinkClick(event: MouseEvent, link: FooterLink): void {
  if (!link.hash) return;
  event.preventDefault();
  if (page.url.pathname === "/") {
    scrollToSection(link.hash, lenis);
    return;
  }
  void goto(link.href);
}

const socialLinks: FooterLink[] = mulverse.socialLinks
  .filter((link) => link.name !== "Website")
  .map((link) => ({ title: link.name, href: link.url }));

function splitWords(text: string): string[] {
  return text.trim().split(/\s+/u).filter(Boolean);
}

function scrollToTop(): void {
  if (!lenis) {
    document.getElementById("top")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    return;
  }
  lenis?.scrollTo(0, {
    duration: 1.5,
    force: true,
    easing: (progress) => Math.min(1, 1.001 - 2 ** (-10 * progress)),
    onComplete: () => lenis?.start(),
  });
}

function scrollToContact(): void {
  if (!lenis) {
    siteFooter?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    return;
  }
  lenis?.scrollTo(siteFooter, {
    duration: 1.1,
    force: true,
    easing: (progress) => Math.min(1, 1.001 - 2 ** (-10 * progress)),
  });
}

function submitNewsletter(event: SubmitEvent): void {
  event.preventDefault();
  newsletterStatus = "unavailable";
}

function clearNewsletterStatus(): void {
  newsletterStatus = "idle";
}

onMount(() => {
  if (prefersReducedMotion()) return;

  let resizeFrame = 0;
  let disposed = false;
  const scroller = document.getElementById("main-content");
  const footerContent = siteFooter.querySelectorAll<HTMLElement>(
    "[data-footer-reveal]",
  );

  const setupFooterReveal = (): void => {
    ScrollTrigger.getById("footer-pin")?.kill();
    ScrollTrigger.getById("footer-pre-drift")?.kill();
    ScrollTrigger.getById("footer-reveal")?.kill();
    gsap.set(preFooterStage, { clearProps: "transform,opacity,visibility" });
    gsap.set(footerReveal, { clearProps: "marginTop" });
    gsap.set(footerContent, { clearProps: "transform,opacity,visibility" });

    // Dwell on full-screen preFooter before #contact enters from the bottom
    gsap.set(footerReveal, { marginTop: "45svh" });

    ScrollTrigger.create({
      id: "footer-pin",
      trigger: preFooter,
      scroller: scroller ?? undefined,
      start: "top top",
      endTrigger: footerReveal,
      end: "top top",
      pin: true,
      pinSpacing: false,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    });

    // Drift preFooter inner content back only as #contact glides over it
    const driftTimeline = gsap.timeline({ paused: true }).to(preFooterStage, {
      scale: 0.88,
      rotation: () => (document.documentElement.dir === "rtl" ? 2.5 : -2.5),
      autoAlpha: 0.32,
      ease: "none",
    });

    ScrollTrigger.create({
      id: "footer-pre-drift",
      trigger: footerReveal,
      scroller: scroller ?? undefined,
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
      id: "footer-reveal",
      trigger: footerReveal,
      scroller: scroller ?? undefined,
      start: "top 88%",
      end: "top 22%",
      scrub: true,
      invalidateOnRefresh: true,
      animation: revealTimeline,
    });

    ScrollTrigger.refresh();
  };
  const handleResize = (): void => {
    if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
    resizeFrame = window.requestAnimationFrame(() => {
      resizeFrame = 0;
      setupFooterReveal();
    });
  };

  setupFooterReveal();
  void document.fonts.ready.then(() => {
    if (!disposed) setupFooterReveal();
  });
  window.addEventListener("resize", handleResize, { passive: true });

  return () => {
    disposed = true;
    window.removeEventListener("resize", handleResize);
    if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
    ScrollTrigger.getById("footer-pin")?.kill();
    ScrollTrigger.getById("footer-pre-drift")?.kill();
    ScrollTrigger.getById("footer-reveal")?.kill();
    gsap.set(preFooterStage, { clearProps: "transform,opacity,visibility" });
    gsap.set(footerReveal, { clearProps: "marginTop" });
    gsap.set(footerContent, { clearProps: "transform,opacity,visibility" });
  };
});
</script>

{#snippet animatedWords(text: string)}
	{@const words = splitWords(text)}
	{#each words as word, index (index)}
		<span data-word>{word}</span>{#if index < words.length - 1}{' '}{/if}
	{/each}
{/snippet}

<section
	class="pre-footer layout-block-inner"
	bind:this={preFooter}
	aria-labelledby="pre-footer-title"
>
	<div class="pre-footer-stage" bind:this={preFooterStage}>
		<div class="pre-footer-copy" use:revealWords={{ once: true }}>
			<div class="pre-footer-top-bar">
				<span class="pre-footer-plus" aria-hidden="true">+</span>
				<p class="pre-footer-eyebrow">{@render animatedWords(m.footer_invitation_eyebrow())}</p>
				<span class="pre-footer-plus" aria-hidden="true">+</span>
			</div>

			<a
				id="pre-footer-title"
				class="pre-footer-headline"
				href="mailto:business@mulverse.com"
				aria-label={m.footer_business_email_aria()}
			>
				{#each [m.footer_invitation_line_one(), m.footer_invitation_line_two(), m.footer_invitation_line_three()] as line (line)}
					{#if line}
						<span class="pre-footer-line">
							<h2>{@render animatedWords(line)}</h2>
						</span>
					{/if}
				{/each}
			</a>

			<div class="pre-footer-bottom-bar">
				<div class="pre-footer-crosshairs" aria-hidden="true">
					<span class="pre-footer-plus">+</span>
					<span class="pre-footer-plus">+</span>
					<span class="pre-footer-plus">+</span>
				</div>
				<button
					type="button"
					class="pre-footer-scroll-pill"
					onclick={scrollToContact}
				>
					<svg class="pill-spark" viewBox="0 0 16 16" fill="none" aria-hidden="true">
						<path d="M8 2v12M3.5 5.5 8 10l4.5-4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
					</svg>
					<span>{m.footer_keep_scrolling_line_one()} {m.footer_keep_scrolling_line_two()}</span>
					<svg class="pill-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
						<path d="M8 3v10m0 0-3.5-3.5M8 13l3.5-3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
					</svg>
				</button>
			</div>
		</div>
		<StickerCannon />
	</div>
</section>

<footer class="footer-reveal" bind:this={footerReveal}>
	<section id="contact" class="app-footer layout-grid-inner" bind:this={siteFooter} role="contentinfo">
		<div class="footer-company" data-footer-reveal>
			<p class="footer-company-name">{mulverse.name}</p>
			<p>{m.company_category()}</p>
			<p>{m.company_tagline()}</p>
			<nav class="footer-sitemap" aria-label={m.footer_sitemap()}>
				{#each sitemapLinks as link (link.title)}
					<Link
						class="footer-link"
						variant="secondary"
						href={link.href}
						aria-label={m.nav_go_to({ label: link.title })}
						data-sveltekit-reset={false}
						onclick={(event: MouseEvent) => handleFooterLinkClick(event, link)}
					>
						{link.title}
					</Link>
				{/each}
			</nav>
		</div>
		<div class="footer-contacts" data-footer-reveal>
			<nav class="footer-socials" aria-label={m.footer_follow_mulverse()}>
				{#each socialLinks as link (link.title)}
					<Link
						class="footer-link"
						variant="secondary"
						href={link.href}
						aria-label={link.title === 'Discord'
							? m.footer_discord_aria()
							: m.nav_follow_on({ label: link.title })}
						target="_blank"
						rel="noopener noreferrer"
					>
						{link.title}
					</Link>
				{/each}
			</nav>
			<div class="footer-contact-groups">
				<div class="footer-contact-group">
					<h2>{m.footer_general_enquiries()}</h2>
					<Link class="footer-contact-link" variant="secondary" href="mailto:hello@mulverse.com" aria-label={m.footer_general_email_aria()} dir="ltr">
						hello@mulverse.com
					</Link>
				</div>
				<div class="footer-contact-group">
					<h2>{m.footer_new_business()}</h2>
					<Link class="footer-contact-link" variant="secondary" href="mailto:business@mulverse.com" aria-label={m.footer_business_email_aria()} dir="ltr">
						business@mulverse.com
					</Link>
				</div>
			</div>
		</div>
		<section class="footer-newsletter" aria-labelledby="footer-newsletter-title" data-footer-reveal>
			<h2 id="footer-newsletter-title">{m.footer_newsletter_title()}</h2>
			<form class="newsletter-form" aria-labelledby="footer-newsletter-title" onsubmit={submitNewsletter}>
				<Input
					class="newsletter-input"
					id="footer-newsletter-email"
					name="email"
					type="email"
					dir="ltr"
					autocomplete="email"
					placeholder={m.footer_newsletter_placeholder()}
					aria-label={m.footer_newsletter_email_aria()}
					aria-describedby="footer-newsletter-status"
					required
					oninput={clearNewsletterStatus}
				/>
				<Button
					class="newsletter-submit"
					variant="ghost"
					size="icon"
					type="submit"
					aria-label={m.footer_newsletter_submit_aria()}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M4.5 12h15m-6-6 6 6-6 6" />
					</svg>
				</Button>
			</form>
			<p id="footer-newsletter-status" class="newsletter-status" role="status" aria-live="polite">
				{newsletterStatus === 'unavailable' ? m.footer_newsletter_not_connected() : ''}
			</p>
		</section>

		<div class="footer-bottom" data-footer-reveal>
			<p class="footer-meta copyright">
				<span dir="ltr">© {new Date().getFullYear()} {mulverse.name}</span>
				<span aria-hidden="true">·</span>
				{m.footer_all_rights_reserved()}
			</p>
			<Link
				class="footer-meta footer-lab"
				variant="muted"
				href="https://labs.mulverse.com/"
				aria-label={m.nav_open_lab()}
				target="_blank"
				rel="noopener noreferrer"
			>
				{m.footer_lab_link()}
			</Link>
			<p class="footer-meta footer-credit">
				{m.footer_built_by()} <span class="footer-heart" aria-hidden="true">♥</span>
			</p>
			<Button
				class="back-to-top"
				variant="default"
				size="icon-lg"
				type="button"
				aria-label={m.footer_go_top_aria()}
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
	.pre-footer {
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

	.pre-footer-stage {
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

	:global(html[dir='rtl']) .pre-footer-eyebrow {
		letter-spacing: 0.02em;
	}

	.pre-footer-headline {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: clamp(0.15em, 0.5vw, 0.35em);
		color: inherit;
		text-decoration: none;
		pointer-events: auto;
		transition: opacity var(--duration-normal) var(--ease-standard);
	}

	.pre-footer-headline:hover {
		opacity: 0.88;
	}

	.pre-footer-line {
		display: inline-block;
		border-bottom: clamp(3px, 0.42vw, 7px) solid currentColor;
		padding-bottom: 0.03em;
	}

	.pre-footer-copy h2 {
		margin: 0;
		font-size: clamp(3.75rem, 11.2vw, 12.75rem);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-display);
		line-height: 1.04;
	}

	:global(html[dir='rtl']) .pre-footer-copy h2 {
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

	.pre-footer-scroll-pill {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.9rem;
		padding: 0.85rem 1.75rem;
		border: 0;
		border-radius: 9999px;
		background: var(--foreground-inverse);
		color: var(--brand-foreground);
		font-size: clamp(0.75rem, 0.85vw, 0.875rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		cursor: pointer;
		pointer-events: auto;
		transition:
			transform var(--duration-normal) var(--ease-standard),
			opacity var(--duration-normal) var(--ease-standard);
	}

	:global(html[dir='rtl']) .pre-footer-scroll-pill {
		letter-spacing: 0;
	}

	.pre-footer-scroll-pill:hover {
		transform: translateY(-2px);
		opacity: 0.94;
	}

	.pre-footer-scroll-pill svg {
		width: 0.95rem;
		height: 0.95rem;
		flex-shrink: 0;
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

	.footer-credit {
		grid-column: 11 / 15;
	}

	.footer-heart {
		color: var(--destructive);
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
		transition: color var(--duration-normal) var(--ease-standard);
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

	:global(.back-to-top:hover > .ball) {
		width: 140%;
		height: 140%;
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.back-to-top > .ball) {
			display: none;
		}
	}

	@media (max-width: 811px) {
		.pre-footer-copy {
			padding-block: 5rem 2.25rem;
		}

		.pre-footer-copy h2 {
			font-size: clamp(3rem, 15vw, 5.25rem);
		}

		.pre-footer-scroll-pill {
			padding: 0.75rem 1.35rem;
		}

		.app-footer {
			grid-template-rows: auto;
			min-height: auto;
			padding-block: clamp(3rem, 12vw, 5rem) clamp(1.5rem, 6vw, 3rem);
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

		.footer-credit {
			grid-column: 4 / 6;
		}

		:global(.back-to-top) {
			grid-column: 6 / 7;
			grid-row: 3;
			width: clamp(3rem, 10vw, 4rem);
		}
	}

</style>
