<script lang="ts">
import { page } from "$app/state";
import { mulverse } from "@mulverse/content/company";
import { Button, Input, Link, prefersReducedMotion } from "@mulverse/ui";
import type { App } from "@mulverse/catalog";
import { onMount } from "svelte";
import BouncingLogos from "#lib/features/catalog/bouncing-logos.svelte";
import { getStorePolicyLinks } from "#lib/content/store-policies.js";
import { getLocalizedStoreHref, type StoreLocale } from "#lib/i18n.js";
import { pulseMascot } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  locale: StoreLocale;
  apps?: readonly App[];
  showPlayground?: boolean;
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
  showPlayground = false,
  paused = false,
  onSelectApp,
}: Props = $props();

const year = new Date().getFullYear();

const socialLinks: readonly FooterLink[] = mulverse.socialLinks.map((link) => ({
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

let footerRevealed = $state(false);
let preFooterRevealed = $state(false);
let newsletterStatus = $state<"idle" | "unavailable">("idle");
let siteFooterEl = $state<HTMLElement | null>(null);
let preFooterEl = $state<HTMLElement | null>(null);

function submitNewsletter(event: SubmitEvent): void {
  event.preventDefault();
  newsletterStatus = "unavailable";
}

function clearNewsletterStatus(): void {
  newsletterStatus = "idle";
}

function scrollToTop(): void {
  pulseMascot(520);
  window.scrollTo({
    top: 0,
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  });
}

onMount(() => {
  if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
    footerRevealed = true;
    preFooterRevealed = true;
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (entry.target === preFooterEl) {
          preFooterRevealed = true;
          observer.unobserve(entry.target);
        } else if (entry.target === siteFooterEl) {
          footerRevealed = true;
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12 },
  );

  if (preFooterEl) observer.observe(preFooterEl);
  if (siteFooterEl) observer.observe(siteFooterEl);

  return () => {
    observer.disconnect();
  };
});
</script>

{#if showPlayground}
	<section
		bind:this={preFooterEl}
		class="store-prefooter border-t border-border/50"
		data-revealed={preFooterRevealed ? "true" : "false"}
		aria-labelledby="store-prefooter-title"
	>
		<div class="store-prefooter-copy">
			<div id="store-prefooter-title" class="store-prefooter-heading">
				<h2>{m.store_prefooter_line_one({}, { locale })}</h2>
				<h2>{m.store_prefooter_line_two({}, { locale })}</h2>
			</div>
			<p>{m.store_prefooter_prompt({}, { locale })}</p>
		</div>

		<BouncingLogos {apps} {locale} {paused} {onSelectApp} />
	</section>
{/if}

<footer class="store-footer-wrap border-t border-border/50">
	<section
		id="contact"
		bind:this={siteFooterEl}
		class="store-app-footer"
		data-revealed={footerRevealed ? "true" : "false"}
		role="contentinfo"
	>
		<div class="footer-company footer-reveal-item" style="--reveal-delay: 0ms">
			<p class="footer-company-name">{mulverse.name}</p>
			<p>{m.store_footer_category({}, { locale })}</p>
			<p>{m.store_footer_tagline({}, { locale })}</p>
			<div class="footer-nav-columns">
				<nav class="footer-sitemap" aria-label={m.store_footer_sitemap({}, { locale })}>
					{#each sitemapLinks as link (link.href)}
						<Link
							class="store-footer-link"
							variant="secondary"
							href={link.external ? link.href : getLocalizedStoreHref(link.href, locale)}
							target={link.external ? "_blank" : undefined}
							rel={link.external ? "noopener noreferrer" : undefined}
						>
							{link.title}
						</Link>
					{/each}
				</nav>

				<nav class="footer-sitemap" aria-label={m.store_footer_policies({}, { locale })}>
					{#each policyLinks as link (link.href)}
						<Link
							class="store-footer-link"
							variant="secondary"
							href={getLocalizedStoreHref(link.href, locale)}
						>
							{link.title}
						</Link>
					{/each}
				</nav>
			</div>
		</div>

		<div class="footer-contacts footer-reveal-item" style="--reveal-delay: 75ms">
			<nav class="footer-socials" aria-label={m.store_footer_follow({}, { locale })}>
				{#each socialLinks as link (link.title)}
					<Link
						class="store-footer-link"
						variant="secondary"
						href={link.href}
						target="_blank"
						rel="noopener noreferrer"
					>
						{link.title}
					</Link>
				{/each}
			</nav>

			<div class="footer-contact-groups">
				<div class="footer-contact-group">
					<h2>{m.store_footer_general_enquiries({}, { locale })}</h2>
					<Link
						class="store-footer-contact-link"
						variant="secondary"
						href="mailto:hello@mulverse.com"
						dir="ltr"
					>
						hello@mulverse.com
					</Link>
				</div>
				<div class="footer-contact-group">
					<h2>{m.store_footer_new_business({}, { locale })}</h2>
					<Link
						class="store-footer-contact-link"
						variant="secondary"
						href="mailto:business@mulverse.com"
						dir="ltr"
					>
						business@mulverse.com
					</Link>
				</div>
			</div>
		</div>

		<section
			class="footer-newsletter footer-reveal-item"
			style="--reveal-delay: 140ms"
			aria-labelledby="store-footer-newsletter-title"
		>
			<h2 id="store-footer-newsletter-title">
				{m.store_footer_updates_title({}, { locale })}
			</h2>
			<form
				class="newsletter-form"
				aria-labelledby="store-footer-newsletter-title"
				onsubmit={submitNewsletter}
			>
				<Input
					class="newsletter-input"
					id="store-footer-newsletter-email"
					name="email"
					type="email"
					dir="ltr"
					autocomplete="email"
					placeholder={m.store_footer_updates_placeholder({}, { locale })}
					aria-label={m.store_footer_updates_email_aria({}, { locale })}
					aria-describedby="store-footer-newsletter-status"
					required
					oninput={clearNewsletterStatus}
				/>
				<Button
					class="newsletter-submit"
					variant="ghost"
					size="icon"
					type="submit"
					aria-label={m.store_footer_updates_submit_aria({}, { locale })}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M4.5 12h15m-6-6 6 6-6 6" />
					</svg>
				</Button>
			</form>
			<p
				id="store-footer-newsletter-status"
				class="newsletter-status"
				role="status"
				aria-live="polite"
			>
				{newsletterStatus === "unavailable"
					? m.store_footer_updates_unavailable({}, { locale })
					: ""}
			</p>
		</section>

		<div class="footer-bottom footer-reveal-item" style="--reveal-delay: 200ms">
			<p class="footer-meta copyright">
				<span dir="ltr">© {year} {mulverse.name}</span>
				<span aria-hidden="true">·</span>
				{m.store_footer_rights({}, { locale })}
			</p>
			<Link
				class="footer-meta store-footer-lab"
				variant="muted"
				href="https://labs.mulverse.com/"
				target="_blank"
				rel="noopener noreferrer"
			>
				{m.store_footer_lab_link({}, { locale })}
			</Link>
			<p class="footer-meta footer-credit">
				{m.store_footer_built_by({}, { locale })}
				<span class="footer-heart" aria-hidden="true">♥</span>
			</p>
			<Button
				class="store-back-to-top"
				variant="default"
				size="icon-lg"
				type="button"
				aria-label={m.store_footer_go_top_aria({}, { locale })}
				onclick={scrollToTop}
			>
				<svg viewBox="0 0 26 27" aria-hidden="true">
					<path
						d="M23.2338 12.28L14.7538 20.8V0.239998H11.3538V20.76L2.87375 12.28L0.59375 14.56L13.0738 27L25.5138 14.56L23.2338 12.28Z"
					/>
				</svg>
				<span class="ball" aria-hidden="true"></span>
			</Button>
		</div>
	</section>
</footer>

<style>
	.store-prefooter {
		position: relative;
		width: 100%;
		min-height: clamp(28rem, 72svh, 44rem);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		margin: 0;
		padding: clamp(3rem, 7vw, 5rem) var(--layout-margin);
		background: var(--canvas);
		color: var(--foreground);
	}

	.store-prefooter-copy {
		position: relative;
		z-index: 2;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: clamp(1rem, 2.5vw, 2rem);
		pointer-events: none;
		text-align: center;
		opacity: 0;
		transform: translate3d(0, 18px, 0);
		text-shadow: 0 2px 24px color-mix(in oklch, var(--canvas) 92%, transparent);
		transition:
			opacity 620ms var(--ease-emphasized),
			transform 620ms var(--ease-emphasized);
	}

	.store-prefooter[data-revealed="true"] .store-prefooter-copy {
		opacity: 1;
		transform: translate3d(0, 0, 0);
	}

	.store-prefooter-heading h2 {
		margin: 0;
		font-size: var(--text-display);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-display);
		line-height: var(--leading-display);
	}

	.store-prefooter-copy > p {
		max-width: 38ch;
		margin: 0;
		color: var(--muted-foreground);
		font-size: var(--text-lead);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-copy);
	}

	.store-footer-wrap {
		margin-top: auto;
		width: 100%;
		overflow: hidden;
		background: var(--canvas);
		color: var(--foreground);
	}

	.store-app-footer {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-columns: repeat(var(--layout-columns-count), minmax(0, 1fr));
		gap: var(--layout-column-gap);
		grid-template-rows: 1fr auto;
		padding-inline: var(--layout-margin);
		padding-block: clamp(4.5rem, 12svh, 9rem) clamp(1.75rem, 4svh, 3rem);
		background: var(--canvas);
		color: var(--foreground);
	}

	.footer-reveal-item {
		opacity: 0;
		transform: translate3d(0, 18px, 0);
		transition:
			opacity 560ms var(--ease-emphasized) var(--reveal-delay, 0ms),
			transform 560ms var(--ease-emphasized) var(--reveal-delay, 0ms);
	}

	.store-app-footer[data-revealed="true"] .footer-reveal-item {
		opacity: 1;
		transform: translate3d(0, 0, 0);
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

	.footer-nav-columns {
		display: flex;
		flex-wrap: wrap;
		gap: clamp(1.25rem, 2.25vw, 2.5rem);
		margin-block-start: calc(var(--layout-column-gap) * 1.5);
	}

	.footer-sitemap {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: calc(var(--layout-column-gap) * 0.4);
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

	:global(.store-footer-link) {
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

	:global(.store-footer-link:hover) {
		color: var(--muted-foreground);
		transform: translateX(calc(var(--inline-direction) * 0.2em));
		text-decoration: none;
	}

	.footer-contact-groups {
		gap: clamp(2.25rem, 4.5vw, 4.5rem);
		margin-block-start: clamp(3rem, 6vw, 5.5rem);
	}

	.footer-contact-group h2 {
		margin: 0 0 0.25em;
		font-size: var(--text-body);
		font-weight: var(--font-weight-semibold);
		line-height: var(--leading-copy);
	}

	:global(.store-footer-contact-link) {
		gap: 0;
		border-radius: 0;
		color: var(--foreground);
		font-size: var(--text-body);
		font-weight: var(--font-weight-medium);
		text-decoration: none;
		transition:
			color var(--duration-normal) var(--ease-standard),
			transform var(--duration-normal) var(--ease-standard);
	}

	:global(.store-footer-contact-link:hover) {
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
		height: auto;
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

	:global(html[dir="rtl"]) .newsletter-form :global(.newsletter-input) {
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
		padding-top: clamp(3.5rem, 10svh, 7rem);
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

	:global(.store-footer-lab) {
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

	:global(.store-footer-lab:hover) {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.footer-credit {
		grid-column: 11 / 15;
	}

	.footer-heart {
		color: var(--destructive);
	}

	:global(.store-back-to-top) {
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

	:global(.store-back-to-top:hover) {
		background: var(--foreground);
		color: var(--primary-foreground);
	}

	:global(.store-back-to-top > svg) {
		position: absolute;
		z-index: 2;
		width: 38%;
		height: 38%;
		fill: currentColor;
		transform: rotate(180deg);
	}

	:global(.store-back-to-top > .ball) {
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

	:global(.store-back-to-top:hover > .ball),
	:global(.store-back-to-top:focus-visible > .ball) {
		width: 140%;
		height: 140%;
	}

	@media (prefers-reduced-motion: reduce) {
		.store-prefooter-copy,
		.footer-reveal-item {
			opacity: 1;
			transform: none;
			transition: none;
		}

		:global(.store-back-to-top > .ball) {
			display: none;
		}
	}

	@media (max-width: 811px) {
		.store-prefooter {
			min-height: clamp(22rem, 58svh, 32rem);
		}

		.store-app-footer {
			grid-template-rows: auto;
			padding-block: clamp(3rem, 12vw, 5rem) clamp(1.5rem, 6vw, 3rem);
		}

		.footer-company {
			grid-column: 1 / 4;
			font-size: var(--text-body);
		}

		.footer-nav-columns {
			gap: clamp(1.25rem, 5vw, 2rem);
			margin-block-start: calc(var(--layout-column-gap) * 1.25);
		}

		.footer-sitemap {
			gap: calc(var(--layout-column-gap) * 0.45);
		}

		.footer-contacts {
			grid-column: 4 / 7;
		}

		.footer-socials {
			gap: calc(var(--layout-column-gap) * 0.4);
			font-size: var(--text-body);
		}

		.footer-contact-groups {
			gap: clamp(1.5rem, 6vw, 2.5rem);
			margin-block-start: clamp(2.25rem, 9vw, 3.5rem);
		}

		.footer-contact-group h2,
		:global(.store-footer-contact-link) {
			font-size: var(--text-body);
		}

		.footer-meta {
			font-size: var(--text-body);
		}

		.footer-newsletter {
			grid-column: 1 / 7;
			gap: clamp(1.25rem, 5vw, 2rem);
			margin-block-start: clamp(2.5rem, 10vw, 4rem);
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
			margin-block-start: clamp(3rem, 12vw, 5rem);
			padding-top: 0;
		}

		.copyright {
			grid-column: 1 / 7;
		}

		:global(.store-footer-lab) {
			grid-column: 1 / 5;
		}

		.footer-credit {
			grid-column: 1 / 5;
		}

		:global(.store-back-to-top) {
			grid-column: 5 / 7;
			grid-row: 2 / 4;
			align-self: end;
			width: clamp(3rem, 10vw, 3.75rem);
		}
	}
</style>
