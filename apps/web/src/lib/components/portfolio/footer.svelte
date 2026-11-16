<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import { mulverse } from '@mulverse/content/company';
	import { Button, Input, Link } from '@mulverse/ui';
	import type Lenis from 'lenis';
	import { m } from '#lib/paraglide/messages.js';
	import { reveal, revealWords } from './motion.js';
	import FruitNinja from './fruit-ninja.svelte';

	type Props = {
		lenis: Lenis | null;
	};

	type FooterLink = {
		title: string;
		href: string;
	};

	let { lenis }: Props = $props();
	let preFooter: HTMLElement;
	let siteFooter: HTMLElement;
	let newsletterStatus = $state<'idle' | 'unavailable'>('idle');

	const sitemapLinks: FooterLink[] = [
		{ title: m.nav_home(), href: '/' },
		{ title: m.nav_about(), href: '/about' }
	];

	const socialLinks: FooterLink[] = mulverse.socialLinks
		.filter((link) => link.name !== 'Website')
		.map((link) => ({ title: link.name, href: link.url }));

	function splitWords(text: string): string[] {
		return text.trim().split(/\s+/u).filter(Boolean);
	}

	function scrollToTop(): void {
		lenis?.scrollTo(0, {
			duration: 1.5,
			force: true,
			easing: (progress) => Math.min(1, 1.001 - 2 ** (-10 * progress)),
			onComplete: () => lenis?.start()
		});
	}

	function submitNewsletter(event: SubmitEvent): void {
		event.preventDefault();
		newsletterStatus = 'unavailable';
	}

	function clearNewsletterStatus(): void {
		newsletterStatus = 'idle';
	}

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);

		const setupFooterReveal = (): void => {
			ScrollTrigger.getById('portfolio-footer-reveal')?.kill();
			gsap.set(siteFooter, { clearProps: 'height,transform' });

			if (siteFooter.offsetHeight > window.innerHeight) return;

			gsap.set(siteFooter, { yPercent: -50, height: '100.5svh' });
			const uncover = gsap.timeline({ paused: true }).to(siteFooter, {
				yPercent: 0,
				ease: 'none'
			});

			ScrollTrigger.create({
				id: 'portfolio-footer-reveal',
				trigger: preFooter,
				start: 'bottom bottom',
				end: '+=100%',
				animation: uncover,
				scrub: true,
				scroller: document.getElementById('main-content') ?? undefined
			});
			ScrollTrigger.refresh();
		};

		setupFooterReveal();
		window.addEventListener('resize', setupFooterReveal);

		return () => {
			window.removeEventListener('resize', setupFooterReveal);
			ScrollTrigger.getById('portfolio-footer-reveal')?.kill();
			gsap.set(siteFooter, { clearProps: 'height,transform' });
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
	<div class="pre-footer-copy" use:revealWords>
		<div id="pre-footer-title">
			{#each [m.footer_invitation_line_one(), m.footer_invitation_line_two(), m.footer_invitation_line_three()] as line (line)}
				{#if line}
					<h2>{@render animatedWords(line)}</h2>
				{/if}
			{/each}
		</div>
		<p>{@render animatedWords(m.footer_products_prompt())}</p>
	</div>
	<FruitNinja />
</section>

<footer class="footer-reveal">
	<section id="contact" class="site-footer layout-grid-inner" bind:this={siteFooter} role="contentinfo">
		<div class="footer-company" use:reveal={{ footer: true }}>
			<p class="footer-company-name">{mulverse.name}</p>
			<p>{m.company_category()}</p>
			<p>{m.company_tagline()}</p>
			<nav class="footer-sitemap" aria-label={m.footer_sitemap()}>
				{#each sitemapLinks as link (link.title)}
					<Link class="footer-link" variant="secondary" href={link.href} aria-label={m.nav_go_to({ label: link.title })} data-sveltekit-reset={false}>
						{link.title}
					</Link>
				{/each}
			</nav>
		</div>
		<div class="footer-contacts" use:reveal={{ footer: true }}>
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
					<Link class="footer-contact-link" variant="secondary" href="mailto:hello@mulverse.com" aria-label={m.footer_general_email_aria()}>
						hello@mulverse.com
					</Link>
				</div>
				<div class="footer-contact-group">
					<h2>{m.footer_new_business()}</h2>
					<Link class="footer-contact-link" variant="secondary" href="mailto:business@mulverse.com" aria-label={m.footer_business_email_aria()}>
						business@mulverse.com
					</Link>
				</div>
			</div>
		</div>
		<section class="footer-newsletter" aria-labelledby="footer-newsletter-title" use:reveal={{ footer: true }}>
			<h2 id="footer-newsletter-title">{m.footer_newsletter_title()}</h2>
			<form class="newsletter-form" aria-labelledby="footer-newsletter-title" onsubmit={submitNewsletter}>
				<Input
					class="newsletter-input"
					id="footer-newsletter-email"
					name="email"
					type="email"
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

		<div class="footer-bottom" use:reveal={{ footer: true }}>
			<p class="footer-meta copyright">© {new Date().getFullYear()} {mulverse.name} · {m.footer_all_rights_reserved()}</p>
			<Link
				class="footer-meta footer-lab"
				variant="muted"
				href="https://lab.mulverse.com/"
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
		width: 100%;
		height: 100svh;
		overflow: hidden;
		margin: 0;
		padding: 0;
		background: var(--portfolio-surface);
		color: var(--portfolio-ink);
	}

	.pre-footer-copy {
		position: absolute;
		z-index: 0;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: calc(var(--portfolio-layout-columns-gap) * 4);
		pointer-events: none;
		text-align: center;
	}

	.pre-footer-copy h2 {
		font-size: var(--portfolio-type-display);
		font-weight: var(--portfolio-weight-medium);
		letter-spacing: var(--portfolio-tracking-display);
		line-height: var(--portfolio-leading-display);
	}

	.pre-footer-copy > p {
		font-size: var(--portfolio-type-lead);
		font-weight: var(--portfolio-weight-medium);
		line-height: var(--portfolio-leading-copy);
	}

	.pre-footer :global(.fruit-field) {
		z-index: 1;
	}

	.footer-reveal {
		width: 100%;
		overflow: hidden;
		background: var(--portfolio-surface);
		color: var(--portfolio-ink);
	}

	.site-footer {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-columns: repeat(var(--portfolio-layout-columns-count), minmax(0, 1fr));
		gap: var(--portfolio-layout-columns-gap);
		grid-template-rows: 1fr auto;
		min-height: 100svh;
		padding-block: clamp(5rem, 23svh, 13rem) clamp(1.5rem, 4svh, 3rem);
		box-shadow: none;
		background: var(--portfolio-surface);
		color: var(--portfolio-ink);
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
		font-size: var(--portfolio-type-body);
		font-weight: var(--portfolio-weight-medium);
		line-height: var(--portfolio-leading-copy);
	}

	.footer-company p {
		margin: 0;
	}

	.footer-company-name {
		font-weight: var(--portfolio-weight-semibold);
	}

	.footer-sitemap {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: calc(var(--portfolio-layout-columns-gap) * 0.35);
		margin-block-start: calc(var(--portfolio-layout-columns-gap) * 1.5);
	}

	.footer-contacts {
		grid-column: 5 / 9;
	}

	.footer-socials {
		gap: calc(var(--portfolio-layout-columns-gap) * 0.4);
		font-size: var(--portfolio-type-body);
		font-weight: var(--portfolio-weight-medium);
		line-height: var(--portfolio-leading-copy);
	}

	:global(.footer-link) {
		position: relative;
		display: inline-flex;
		width: fit-content;
		gap: 0;
		border-radius: 0;
		color: var(--portfolio-ink);
		font-size: inherit;
		font-weight: inherit;
		text-decoration: none;
		transition:
			color var(--motion-standard) var(--motion-ease-standard),
			transform var(--motion-standard) var(--motion-ease-standard);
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
		font-weight: var(--portfolio-weight-semibold);
		line-height: var(--portfolio-leading-copy);
	}

	:global(.footer-contact-link) {
		gap: 0;
		border-radius: 0;
		color: var(--portfolio-ink);
		font: inherit;
		text-decoration: none;
		transition:
			color var(--motion-standard) var(--motion-ease-standard),
			transform var(--motion-standard) var(--motion-ease-standard);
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
		font-size: var(--portfolio-type-heading);
		font-weight: var(--portfolio-weight-regular);
		letter-spacing: var(--portfolio-tracking-heading);
		line-height: var(--portfolio-leading-heading);
	}

	.newsletter-form {
		display: flex;
		width: 100%;
		min-height: clamp(3.75rem, 4.5vw, 5.25rem);
		align-items: center;
		gap: var(--portfolio-layout-columns-gap);
		padding-inline: clamp(1rem, 1.5vw, 1.5rem);
		border-radius: calc(var(--radius) * 1.5);
		background: var(--secondary);
		transition:
			background-color var(--motion-standard) var(--motion-ease-standard),
			box-shadow var(--motion-standard) var(--motion-ease-standard);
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
		color: var(--portfolio-ink);
		font: inherit;
		font-size: var(--portfolio-type-body);
		padding: 0;
		box-shadow: none;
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
		color: var(--portfolio-ink);
		transition:
			background-color var(--motion-standard) var(--motion-ease-standard),
			transform var(--motion-standard) var(--motion-ease-standard);
	}

	.newsletter-form :global(.newsletter-submit:hover) {
		background: color-mix(in srgb, var(--portfolio-ink) 8%, transparent);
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
		margin: calc(var(--portfolio-layout-columns-gap) * -1.5) 0 0;
		color: var(--muted-foreground);
		font-size: var(--portfolio-type-body);
		line-height: var(--portfolio-leading-copy);
	}

	.newsletter-status:empty {
		display: none;
	}

	.footer-bottom {
		grid-column: 1 / -1;
		display: grid;
		grid-template-columns: repeat(var(--portfolio-layout-columns-count), minmax(0, 1fr));
		align-items: center;
		gap: var(--portfolio-layout-columns-gap);
		padding-top: clamp(4rem, 12svh, 8rem);
	}

	.footer-meta {
		min-width: 0;
		margin: 0;
		color: var(--portfolio-ink);
		font-size: var(--portfolio-type-body);
		font-weight: var(--portfolio-weight-medium);
		line-height: var(--portfolio-leading-copy);
	}

	.copyright {
		grid-column: 1 / 7;
	}

	:global(.footer-lab) {
		min-width: 0;
		grid-column: 7 / 11;
		gap: 0;
		border-radius: 0;
		color: var(--portfolio-ink);
		font-size: var(--portfolio-type-body);
		font-weight: var(--portfolio-weight-medium);
		line-height: var(--portfolio-leading-copy);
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
		transition: color var(--motion-standard) var(--motion-ease-standard);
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
			width var(--motion-slow) var(--motion-ease-emphasized),
			height var(--motion-slow) var(--motion-ease-emphasized);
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
		.pre-footer-copy h2 {
			font-size: var(--portfolio-type-display);
			line-height: var(--portfolio-leading-display);
		}

		.pre-footer-copy > p {
			font-size: var(--portfolio-type-lead);
			line-height: var(--portfolio-leading-copy);
		}

		.site-footer {
			grid-template-rows: auto;
			min-height: auto;
			padding-block: clamp(3rem, 12vw, 5rem) clamp(1.5rem, 6vw, 3rem);
		}

		.footer-company {
			grid-column: 1 / 3;
			font-size: var(--portfolio-type-lead);
		}

		.footer-sitemap {
			gap: calc(var(--portfolio-layout-columns-gap) * 0.35);
			margin-block-start: calc(var(--portfolio-layout-columns-gap) * 1.25);
		}

		.footer-contacts {
			grid-column: 3 / 7;
		}

		.footer-socials {
			gap: calc(var(--portfolio-layout-columns-gap) * 0.3);
			font-size: var(--portfolio-type-lead);
		}

		.footer-contact-groups {
			gap: clamp(1.5rem, 6vw, 2.5rem);
			margin-block-start: clamp(2.5rem, 10vw, 4rem);
		}

		.footer-contact-group h2,
		:global(.footer-contact-link) {
			font-size: var(--portfolio-type-lead);
		}

		.footer-meta {
			font-size: var(--portfolio-type-lead);
		}

		.footer-newsletter {
			grid-column: 1 / 7;
			gap: clamp(1.25rem, 5vw, 2rem);
			margin-block-start: clamp(3rem, 12vw, 5rem);
		}

		.footer-newsletter h2 {
			max-width: 13ch;
			font-size: var(--portfolio-type-heading);
		}

		.newsletter-form {
			min-height: 3.75rem;
			padding-inline: 1rem;
			border-radius: var(--radius);
		}

		.newsletter-form :global(.newsletter-input) {
			font-size: var(--portfolio-type-lead);
		}

		.newsletter-form :global(.newsletter-submit) {
			width: 2.5rem;
		}

		.footer-bottom {
			grid-template-columns: repeat(var(--portfolio-layout-columns-count), minmax(0, 1fr));
			gap: calc(var(--portfolio-layout-columns-gap) * 0.75);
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
