<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import { reveal } from './motion.js';
	import FruitNinja from './fruit-ninja.svelte';

	let athensTime = $state('');
	let preFooter: HTMLElement;
	let siteFooter: HTMLElement;

	onMount(() => {
		const updateTime = (): void => {
			athensTime = new Intl.DateTimeFormat('en-GB', {
				timeZone: 'Europe/Athens',
				hour: '2-digit',
				minute: '2-digit',
				second: '2-digit',
				hour12: false
			}).format(new Date());
		};

		updateTime();
		const interval = window.setInterval(updateTime, 1000);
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
			window.clearInterval(interval);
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
			<h2>Let's slice through</h2>
			<h2>your next challenge</h2>
			<h2>together!</h2>
		</div>
		<p>Start your project with a trusted partner today.</p>
	</div>
	<FruitNinja />
</section>

<footer class="footer-reveal">
	<section class="site-footer layout-grid-inner" bind:this={siteFooter} role="contentinfo">
	<div class="footer-column" use:reveal={{ footer: true }}>
		<h2 class="footer-title">Sitemap</h2>
		<a href="/">Home</a>
		<a href="/about">About me</a>
		<a href="/projects">Projects</a>
	</div>
	<div class="footer-column" use:reveal={{ footer: true }}>
		<h2 class="footer-title">Follow me</h2>
		<a href="https://www.linkedin.com/in/giats/" target="_blank" rel="noreferrer">LinkedIn</a>
		<a href="https://github.com/Giats2498" target="_blank" rel="noreferrer">GitHub</a>
		<a href="https://www.instagram.com/giats_/" target="_blank" rel="noreferrer">Instagram</a>
	</div>
	<div class="footer-email" use:reveal={{ footer: true }}>
		<p>Work With Me:</p>
		<a href="mailto:vaggelisgiats@gmail.com" aria-label="Send email">
			<span>vaggelisgiats@gmail.com</span>
			<svg class="email-underline" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true">
				<path
					d="M0,56.5c0,0,298.666,0,399.333,0C448.336,56.5,513.994,46,597,46c77.327,0,135,10.5,200.999,10.5c95.996,0,402.001,0,402.001,0"
				/>
			</svg>
		</a>
	</div>

	<div class="footer-meta" use:reveal={{ footer: true }}>
		<p>Based in Thessaloniki, Greece</p>
		<p>Current Time: {athensTime}</p>
	</div>
	<div class="footer-meta" use:reveal={{ footer: true }}>
		<p>Availability</p>
		<p>Currently available for limited projects</p>
	</div>
	<div class="footer-meta copyright" use:reveal={{ footer: true }}>
		<p>© 2025 · Evangelos Giatsidis</p>
		<p>All Rights Reserved</p>
	</div>

	<a class="footer-wordmark" href="/" aria-label="GIATS — Back to home">GIATS</a>
	<a class="back-to-top" href="#top" aria-label="Back to top">
		<span aria-hidden="true">↑</span>
	</a>
	</section>
</footer>

<style>
	.pre-footer {
		position: relative;
		width: 100%;
		height: 100svh;
		min-height: 38rem;
		overflow: hidden;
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
		gap: clamp(2.5rem, 5vw, 5rem);
		pointer-events: none;
		text-align: center;
	}

	.pre-footer-copy h2 {
		font-size: clamp(2.3rem, 5.3vw, 5.3rem);
		font-weight: 500;
		letter-spacing: -0.07em;
		line-height: 1.05;
	}

	.pre-footer-copy > p {
		font-size: clamp(0.9rem, 1.1vw, 1.1rem);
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
		grid-template-columns: repeat(16, minmax(0, 1fr));
		column-gap: var(--portfolio-gutter);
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
		gap: 0.65rem;
		padding-top: calc(var(--portfolio-layout-columns-gap) * 4);
		font-size: clamp(0.85rem, 1.15vw, 1.15rem);
	}

	.footer-title,
	.footer-email > p {
		margin-bottom: 0.6rem;
		font-size: clamp(0.85rem, 1.2vw, 1.2rem);
		font-weight: 600;
	}

	.footer-column a,
	.footer-email a {
		width: fit-content;
		transition: opacity 180ms ease;
	}

	.footer-column a:hover,
	.footer-email a:hover {
		opacity: 0.7;
	}

	.footer-email {
		grid-column: 9 / 17;
		padding-top: calc(var(--portfolio-layout-columns-gap) * 4);
	}

	.footer-email > a {
		position: relative;
		display: block;
		width: fit-content;
		max-width: 100%;
		font-size: clamp(1.15rem, 2.5vw, 2.5rem);
		letter-spacing: -0.04em;
		line-height: 1.65;
		white-space: nowrap;
	}

	.email-underline {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		width: 300%;
		height: 0.08em;
		overflow: visible;
		fill: none;
		stroke: currentColor;
		stroke-width: 0.03em;
		transition: transform 700ms cubic-bezier(0, 0.25, 0.5, 1);
	}

	.footer-email > a:hover .email-underline {
		transform: translateX(-65.5%);
	}

	.footer-meta {
		grid-column: span 4;
		font-size: clamp(0.7rem, 0.85vw, 0.85rem);
	}

	.footer-meta p + p {
		padding-top: 0.7rem;
	}

	.footer-wordmark {
		grid-column: 1 / 13;
		align-self: end;
		margin: 2rem 0 -0.03em -0.03em;
		font-size: clamp(7rem, 15.2vw, 15.2vw);
		font-weight: 700;
		letter-spacing: -0.095em;
		line-height: 0.83;
	}

	.back-to-top {
		position: relative;
		grid-column: 13 / 17;
		align-self: end;
		justify-self: end;
		display: grid;
		width: clamp(2.75rem, 4vw, 4rem);
		aspect-ratio: 1;
		place-items: center;
		margin-bottom: 0.4rem;
		overflow: hidden;
		border-radius: 50%;
		background: var(--portfolio-white);
		color: var(--portfolio-ink);
		font-size: 1.5rem;
		transition: background-color 300ms ease;
	}

	.back-to-top::before {
		position: absolute;
		inset: 100% 0 0;
		border-radius: 50%;
		background: #8d5d49;
		content: '';
		transition: inset 500ms cubic-bezier(0.4, 0, 0.1, 1);
	}

	.back-to-top:hover::before {
		inset-block-start: 0;
	}

	.back-to-top span {
		position: relative;
		z-index: 1;
	}

	@media (max-width: 811px) {
		.pre-footer-copy h2 {
			font-size: clamp(2rem, 8vw, 3.5rem);
		}

		.site-footer {
			grid-template-columns: repeat(6, minmax(0, 1fr));
			column-gap: 0.75rem;
		}

		.footer-column {
			padding-top: calc(var(--portfolio-layout-columns-gap) * 1.5);
		}

		.footer-column:first-child {
			grid-column: 1 / 4;
		}

		.footer-column:nth-child(2) {
			grid-column: 4 / 7;
		}

		.footer-email {
			grid-column: 1 / 7;
			padding-top: var(--portfolio-layout-columns-gap);
		}

		.footer-email > a {
			font-size: clamp(1.15rem, 5vw, 2rem);
		}

		.footer-meta {
			grid-column: 1 / 7;
			padding-top: var(--portfolio-layout-columns-gap);
		}

		.copyright {
			text-align: left;
		}

		.footer-wordmark {
			grid-column: 1 / 6;
			margin-top: 3rem;
			font-size: 22.2vw;
			line-height: 0.85;
		}

		.back-to-top {
			grid-column: 6 / 7;
			width: 10vw;
			margin-bottom: 0.4rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.footer-column a,
		.footer-email a,
		.email-underline,
		.back-to-top::before {
			transition: none;
		}
	}
</style>
