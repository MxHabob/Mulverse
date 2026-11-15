<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import { mulverse } from '@mulverse/content/company';
	import type Lenis from 'lenis';
	import { m } from '#lib/paraglide/messages.js';
	import { fluidButton } from './motion.js';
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

	const sitemapLinks: FooterLink[] = [
		{ title: m.nav_home(), href: '/' },
		{ title: m.nav_about(), href: '/about' }
	];

	const socialLinks: FooterLink[] = mulverse.socialLinks
		.filter((link) => link.name !== 'Website')
		.map((link) => ({ title: link.name, href: link.url }));
	const websiteLink = mulverse.socialLinks.find((link) => link.name === 'Website');
	const communityLink = mulverse.socialLinks.find((link) => link.name === 'Discord');

	function revealFooter(node: HTMLElement) {
		Array.from(node.children).forEach((child, index) => {
			if (child instanceof HTMLElement) {
				child.style.setProperty('--i', String(index));
			}
		});

		const observer = new IntersectionObserver(([entry]) => {
			if (entry && entry.boundingClientRect.top > 0) {
				node.classList.toggle('visible-footer', entry.isIntersecting);
			}
		});
		observer.observe(node);

		return {
			destroy() {
				observer.disconnect();
			}
		};
	}

	function scrollToTop(): void {
		lenis?.scrollTo(0, {
			duration: 1.5,
			force: true,
			easing: (progress) => Math.min(1, 1.001 - 2 ** (-10 * progress)),
			onComplete: () => lenis?.start()
		});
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

<section
	class="pre-footer layout-block-inner"
	bind:this={preFooter}
	aria-labelledby="pre-footer-title"
>
	<div class="pre-footer-copy">
		<div id="pre-footer-title">
			{#each [m.footer_invitation_line_one(), m.footer_invitation_line_two(), m.footer_invitation_line_three()] as line (line)}
				<h2>{line}</h2>
			{/each}
		</div>
		<p>{m.footer_products_prompt()}</p>
	</div>
	<FruitNinja />
</section>

<footer class="footer-reveal">
	<section class="site-footer layout-grid-inner" bind:this={siteFooter} role="contentinfo">
		<div class="footer-column footer-appear" use:revealFooter>
			<h2 class="footer-title">{m.footer_sitemap()}</h2>
			{#each sitemapLinks as link (link.title)}
				<a href={link.href} aria-label={m.nav_go_to({ label: link.title })} data-sveltekit-reset="false">
					<span>{link.title}</span>
					<svg viewBox="0 0 26 27" aria-hidden="true">
						<path d="M23.2338 12.28L14.7538 20.8V0.239998H11.3538V20.76L2.87375 12.28L0.59375 14.56L13.0738 27L25.5138 14.56L23.2338 12.28Z" />
					</svg>
				</a>
			{/each}
		</div>
		<div class="footer-column footer-appear" use:revealFooter>
			<h2 class="footer-title">{m.footer_follow_mulverse()}</h2>
			{#each socialLinks as link (link.title)}
				<a href={link.href} aria-label={m.nav_follow_on({ label: link.title })} target="_blank" rel="noopener noreferrer">
					<span>{link.title}</span>
					<svg viewBox="0 0 26 27" aria-hidden="true">
						<path d="M23.2338 12.28L14.7538 20.8V0.239998H11.3538V20.76L2.87375 12.28L0.59375 14.56L13.0738 27L25.5138 14.56L23.2338 12.28Z" />
					</svg>
				</a>
			{/each}
		</div>
		<div class="footer-email footer-appear" use:revealFooter>
			<p>{m.footer_join_community()}</p>
			<a href={communityLink?.url ?? websiteLink?.url ?? '/'} aria-label={m.footer_discord_aria()} target="_blank" rel="noopener noreferrer">
				<span>Discord</span>
			</a>
		</div>

		<div class="footer-meta footer-appear location" use:revealFooter>
			<p>{m.company_category()}</p>
			<p>{m.company_tagline()}</p>
		</div>
		<div class="footer-meta footer-appear availability" use:revealFooter>
			<p>{m.footer_our_vision()}</p>
			<p>{m.company_tagline()}</p>
		</div>
		<div class="footer-meta footer-appear copyright" use:revealFooter>
			<p>© {new Date().getFullYear()} · {mulverse.name}</p>
			<p>{m.footer_all_rights_reserved()}</p>
		</div>

		<a class="footer-wordmark" href="/" aria-label={m.footer_back_home_aria()}>{mulverse.name}</a>
		<button class="back-to-top" type="button" aria-label={m.footer_go_top_aria()} onclick={scrollToTop} use:fluidButton>
			<svg viewBox="0 0 26 27" aria-hidden="true">
				<path d="M23.2338 12.28L14.7538 20.8V0.239998H11.3538V20.76L2.87375 12.28L0.59375 14.56L13.0738 27L25.5138 14.56L23.2338 12.28Z" />
			</svg>
			<span class="ball" aria-hidden="true"></span>
		</button>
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
		background: var(--portfolio-white);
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
		font-size: 6.7vw;
		font-weight: 550;
		line-height: 1.2;
	}

	.pre-footer-copy > p {
		font-size: 1.5vw;
		font-weight: 550;
		line-height: 1.4;
	}

	.pre-footer :global(.fruit-field) {
		z-index: 1;
	}

	.footer-reveal {
		width: 100%;
		overflow: hidden;
	}

	.site-footer {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-columns: repeat(var(--portfolio-layout-columns-count), minmax(0, 1fr));
		gap: var(--portfolio-layout-columns-gap);
		box-shadow: none;
		background: transparent;
		color: var(--portfolio-white);
	}

	.footer-column,
	.footer-meta {
		display: flex;
		flex-direction: column;
	}

	.footer-column:first-child {
		grid-column: 1 / 5;
	}

	.footer-column:nth-child(2) {
		grid-column: 5 / 9;
	}

	.footer-column {
		padding-top: calc(var(--portfolio-layout-columns-gap) * 4);
		font-size: 1.15vw;
		font-weight: 550;
		line-height: 1.4;
	}

	.footer-title {
		margin: 0;
		padding-bottom: var(--portfolio-layout-columns-gap);
		color: var(--portfolio-white);
		font-size: 1.5vw;
		font-weight: 550;
		line-height: 1.4;
	}

	.footer-column > a {
		position: relative;
		display: block;
		width: fit-content;
		overflow: hidden;
		padding-top: calc(var(--portfolio-layout-columns-gap) * 0.5);
		color: var(--portfolio-white);
		text-decoration: none;
	}

	.footer-column > a > span {
		position: relative;
		display: inline-block;
		transition: transform 0.4s cubic-bezier(0.4, 0, 0.1, 1);
	}

	.footer-column > a > svg {
		position: absolute;
		top: 0;
		inset-inline-start: -1vw;
		width: 0.75vw;
		height: 0.75vw;
		overflow: hidden;
		fill: var(--portfolio-white);
		transform: scaleX(var(--inline-direction)) rotate(-90deg);
		transition: transform 0.4s ease-in;
	}

	.footer-column > a:hover > span {
		transform: translate3d(calc(var(--inline-direction) * 0.6vw), 0, 0);
	}

	.footer-column > a:hover > svg {
		transform: translate3d(calc(var(--inline-direction) * 1vw), 0, 0)
			scaleX(var(--inline-direction)) rotate(-150deg);
	}

	.footer-email {
		grid-column: 9 / 17;
		padding-top: calc(var(--portfolio-layout-columns-gap) * 4);
		width: min-content;
	}

	.footer-email > p {
		margin: 0;
		color: var(--portfolio-white);
		font-size: 2.3vw;
		font-weight: 550;
		line-height: 1.3;
	}

	.footer-email > a {
		position: relative;
		display: block;
		width: fit-content;
		max-width: 100%;
		color: var(--portfolio-white);
		font-size: 2.3vw;
		font-weight: 550;
		line-height: 1.78;
		white-space: nowrap;
	}

	.footer-meta {
		display: flex;
		flex-direction: column;
		font-size: 0.85vw;
		font-weight: 550;
		line-height: 1.4;
	}

	.footer-meta p {
		margin: 0;
	}

	.footer-meta.location {
		grid-column: 1 / 9;
	}

	.footer-meta.availability {
		grid-column: 9 / 13;
	}

	.footer-meta.copyright {
		grid-column: 13 / 17;
		text-align: end;
	}

	.footer-meta p + p {
		padding-top: calc(var(--portfolio-layout-columns-gap) * 0.5);
	}

	.footer-appear > * {
		transform: translateY(100%) skewY(1deg);
		opacity: 0;
		transition:
			transform 0.45s ease-out,
			opacity 0.45s ease-out;
		transition-delay: calc(100ms * var(--i));
	}

	:global(.footer-appear.visible-footer > *) {
		transform: translateY(0) skewY(0);
		opacity: 1;
	}

	.footer-wordmark {
		grid-column: 1 / 13;
		align-self: end;
		margin: 0;
		color: var(--portfolio-white);
		font-size: 15.2vw;
		font-weight: 700;
		letter-spacing: -0.095em;
		line-height: 12.628vw;
		text-decoration: none;
		transform: translate(calc(var(--inline-direction) * -0.3vw), 2.1vw);
	}

	.back-to-top {
		--fillColor: #f2ffbd;
		position: relative;
		grid-column: 13 / 17;
		z-index: 2;
		align-self: end;
		justify-self: end;
		display: grid;
		width: 4vw;
		height: 4vw;
		place-items: center;
		margin: 0;
		padding: 0;
		overflow: hidden;
		border: 0;
		border-radius: 50%;
		background: var(--portfolio-white);
		color: var(--portfolio-ink);
		box-shadow:
			0 0.32vw 0.52vw #0000000a,
			0 0.12vw 0.22vw #0000000a;
	}

	.back-to-top > svg {
		position: absolute;
		top: 1.25vw;
		inset-inline-start: 1.25vw;
		z-index: 2;
		width: 1.5vw;
		height: 1.5vw;
		fill: var(--portfolio-ink);
		transform: rotate(180deg);
	}

	.back-to-top > .ball {
		position: absolute;
		z-index: 1;
		display: block;
		width: 0;
		height: 0;
		border-radius: 40vw;
		background: var(--fillColor);
		transform: translate(-50%, -50%);
		transition:
			width 0.6s cubic-bezier(0.4, 0, 0.1, 1),
			height 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	.back-to-top:hover > .ball {
		width: 25vw;
		height: 25vw;
	}

	@media (max-width: 811px) {
		.pre-footer-copy h2 {
			font-size: 9.4vw;
			line-height: 1.3;
		}

		.pre-footer-copy > p {
			font-size: 3.4vw;
			line-height: 1.4;
		}

		.site-footer {
			padding-top: var(--portfolio-layout-columns-gap);
			padding-bottom: var(--portfolio-layout-columns-gap);
		}

		.footer-column {
			padding-top: calc(var(--portfolio-layout-columns-gap) * 1.5);
		}

		.footer-column > a {
			padding-top: calc(var(--portfolio-layout-columns-gap) * 0.25);
		}

		.footer-title {
			font-size: 3.4vw;
		}

		.footer-column:first-child {
			grid-column: 1 / 3;
		}

		.footer-column:nth-child(2) {
			grid-column: 3 / 7;
		}

		.footer-column {
			font-size: 3.1vw;
		}

		.footer-email {
			grid-column: 1 / 7;
			padding-top: var(--portfolio-layout-columns-gap);
		}

		.footer-email > p,
		.footer-email > a {
			font-size: 5.9vw;
			line-height: 1.4;
		}

		.footer-email > a {
			line-height: 1.6;
		}

		.footer-column > a > svg {
			inset-inline-start: -2vw;
			width: 2vw;
			height: 2vw;
		}

		.footer-column > a:hover > span {
			transform: translate3d(calc(var(--inline-direction) * 1.8vw), 0, 0);
		}

		.footer-column > a:hover > svg {
			transform: translate3d(calc(var(--inline-direction) * 2vw), 0, 0)
				scaleX(var(--inline-direction)) rotate(-150deg);
		}

		.footer-meta {
			grid-column: 1 / 7;
			padding-top: var(--portfolio-layout-columns-gap);
			font-size: 2.8vw;
		}

		.footer-meta.location,
		.footer-meta.availability,
		.footer-meta.copyright {
			grid-column: 1 / 7;
		}

		.footer-meta.copyright {
			text-align: start;
		}

		.footer-wordmark {
			grid-column: 1 / 6;
			margin-top: 3rem;
			font-size: 22.2vw;
			line-height: 17.428vw;
		}

		.back-to-top {
			grid-column: 6 / 7;
			width: 10vw;
			height: 10vw;
		}

		.back-to-top > svg {
			top: 3.05vw;
			inset-inline-start: 3.05vw;
			width: 4vw;
			height: 4vw;
		}

		.back-to-top:hover > .ball {
			width: 80vw;
			height: 80vw;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.footer-column > a > span {
			transition: transform 0.4s cubic-bezier(0.4, 0, 0.1, 1) !important;
		}

		.footer-column > a > svg {
			transition: transform 0.4s ease-in !important;
		}

		.footer-appear > * {
			transition:
				transform 0.45s ease-out,
				opacity 0.45s ease-out !important;
		}

		.back-to-top > .ball {
			transition:
				width 0.6s cubic-bezier(0.4, 0, 0.1, 1),
				height 0.6s cubic-bezier(0.4, 0, 0.1, 1) !important;
		}
	}
</style>
