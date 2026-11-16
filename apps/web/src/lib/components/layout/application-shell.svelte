<script lang="ts">
	import { page } from '$app/state';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { InteractionProvider, prefersReducedMotion, Toaster } from '@mulverse/ui';
	import { products } from '@mulverse/content/products';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import Lenis from 'lenis';
	import Background from '#lib/components/graphics/background.svelte';
	import FluidField from '#lib/components/graphics/fluid-field.svelte';
	import Loader from '#lib/components/layout/loader.svelte';
	import Navigation from '#lib/components/portfolio/navigation.svelte';
	import PortfolioFooter from '#lib/components/portfolio/footer.svelte';
	import NextPageTransition from '#lib/components/portfolio/next-page-transition.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { Snippet } from 'svelte';

	let { children }: { children?: Snippet } = $props();
	let nextPage = $derived.by(() => {
		if (page.route.id === '/') {
			return {
				title: m.nav_about(),
				href: '/about'
			};
		}

		if (page.route.id === '/about') {
			return {
				title: m.nav_projects(),
				href: '/p'
			};
		}

		if (page.route.id === '/p') {
			const firstProduct = products[0];
			return {
				title: firstProduct.title,
				href: `/p/${firstProduct.id}`
			};
		}

		if (page.route.id === '/p/[slug]' && page.params.slug) {
			const currentIndex = products.findIndex((product) => product.id === page.params.slug);
			const nextProduct = products[(currentIndex + 1) % products.length];
			return {
				title: nextProduct.title,
				href: `/p/${nextProduct.id}`
			};
		}

		return {
			title: m.nav_home(),
			href: '/'
		};
	});
	let introComplete = $state(false);
	let menuOpen = $state(false);
	let routeLoading = $state(false);
	let siteAudioEnabled = $state(false);
	let lenis = $state.raw<Lenis | null>(null);
	let pageStage = $state<HTMLDivElement | null>(null);
	let mainScroller: HTMLElement;
	let mainContainer: HTMLDivElement;
	let loaderOverlay = $state<HTMLDivElement | null>(null);
	let scrollbarThumb: HTMLSpanElement;
	let transitionPending = $state(false);
	let fadeTimer = 0;

	onNavigate(async ({ from, to }) => {
		const stage = pageStage;
		if (!from || !to || from.url.pathname === to.url.pathname || !introComplete || !stage) return;

		if (prefersReducedMotion()) {
			menuOpen = false;
			transitionPending = false;
			routeLoading = false;
			lenis?.start();
			return;
		}

		const inlineDirection = document.documentElement.dir === 'rtl' ? -1 : 1;
		transitionPending = true;
		if (menuOpen) {
			menuOpen = false;
			await new Promise<void>((resolve) => window.setTimeout(resolve, 800));
		}

		lenis?.stop();

		await new Promise<void>((resolve) => {
			gsap
				.timeline({
					onComplete: () => {
						gsap.set(mainScroller, { xPercent: 100 * inlineDirection });
						routeLoading = true;
						lenis?.scrollTo(0, { force: true });
						resolve();
					},
					defaults: { ease: 'power2.inOut' }
				})
				.to('#scrollbar', { autoAlpha: 0, duration: 0.5 }, 0)
				.to(
					document.querySelector('.site-header'),
					{
						autoAlpha: 0,
						duration: 0.5,
						onComplete: () => {
							gsap.set('.site-header', { x: 0, top: 0, scale: 1 });
							gsap.set(loaderOverlay, {
								xPercent: 100 * inlineDirection,
								scale: 0.9,
								borderRadius: '1.3888888889vw',
								autoAlpha: 1
							});
						},
						overwrite: true
					},
					0
				)
				.to(stage, { height: '90svh', opacity: 1, duration: 0.5 }, 0)
				.to(
					mainScroller,
					{
						scale: 0.9,
						border: '2px solid var(--portfolio-surface)',
						borderRadius: '1.3888888889vw',
						duration: 0.5
					},
					0
				)
				.to(mainScroller, { xPercent: -100 * inlineDirection, duration: 0.5 }, 0.5)
				.to(loaderOverlay, { xPercent: 0, duration: 0.5 }, 0.5);
		});
	});

	afterNavigate(({ from, to }) => {
		const stage = pageStage;
		const overlay = loaderOverlay;
		if (!from || !to || !transitionPending || !stage || !overlay) return;
		const inlineDirection = document.documentElement.dir === 'rtl' ? -1 : 1;
		gsap.set(mainScroller, {
			xPercent: 100 * inlineDirection,
			scale: 0.9,
			opacity: 1,
			height: '100%',
			border: '2px solid var(--portfolio-surface)',
			borderRadius: '1.3888888889vw',
			pointerEvents: 'none'
		});

		gsap
			.timeline({
				defaults: { ease: 'power2.inOut' },
				onComplete: () => {
					transitionPending = false;
					routeLoading = false;
					lenis?.start();
					ScrollTrigger.refresh();
				}
			})
			.to(overlay, { xPercent: -100 * inlineDirection, duration: 0.5 }, 2.5)
			.to(stage, { height: '90svh', duration: 0.01 }, 2.5)
			.to(mainScroller, { xPercent: 0, duration: 0.5 }, 2.5)
			.to(mainScroller, { scale: 1, borderRadius: 0, duration: 0.5 }, 3)
			.fromTo(
				document.querySelector('.site-header'),
				{ autoAlpha: 0 },
				{ autoAlpha: 1, duration: 0.45 },
				3.3
			)
			.to(
				stage,
				{
					height: '100svh',
					duration: 0.5
				},
				3
			)
			.set(mainScroller, { border: 'none', pointerEvents: 'auto' }, 3.3)
			.set(overlay, { xPercent: 100 * inlineDirection, autoAlpha: 0 }, 3);
	});

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);
		gsap.ticker.lagSmoothing(0);
		const smoothScroll = new Lenis({
			smoothWheel: true,
			syncTouch: true,
			respectReducedMotion: true,
			wrapper: mainScroller,
			content: mainContainer
		});
		const onTick = (time: number): void => smoothScroll.raf(time * 1000);
		const onScroll = (event: Lenis): void => {
			ScrollTrigger.update();
			if (!introComplete || menuOpen) return;
			const progress = event.limit ? event.scroll / event.limit : 0;
			gsap.to(scrollbarThumb, {
				top: `${Math.min(74, Math.max(0, progress * 74))}svh`,
				duration: 0.3,
				overwrite: 'auto'
			});
			gsap.to('#scrollbar', { autoAlpha: 1, duration: 0.3 });
			window.clearTimeout(fadeTimer);
			fadeTimer = window.setTimeout(() => {
				gsap.to('#scrollbar', { autoAlpha: 0, duration: 0.5 });
			}, 1500);
		};

		lenis = smoothScroll;
		ScrollTrigger.defaults({ scroller: mainScroller });
		smoothScroll.stop();
		smoothScroll.on('scroll', onScroll);
		gsap.ticker.add(onTick);

		return () => {
			window.clearTimeout(fadeTimer);
			smoothScroll.off('scroll', onScroll);
			smoothScroll.destroy();
			gsap.ticker.remove(onTick);
			ScrollTrigger.getAll().forEach((trigger) => {
				trigger.kill();
			});
			lenis = null;
		};
	});

	function handleIntroProgressComplete(): void {
		const stage = pageStage;
		const overlay = loaderOverlay;
		if (!stage || !overlay) return;

		if (prefersReducedMotion()) {
			introComplete = true;
			routeLoading = false;
			gsap.set(stage, { height: '100svh' });
			gsap.set(mainScroller, {
				xPercent: 0,
				scale: 1,
				opacity: 1,
				height: '100%',
				border: 'none',
				borderRadius: 0,
				pointerEvents: 'auto'
			});
			gsap.set('.site-header', { autoAlpha: 1, x: 0, top: 0, scale: 1 });
			gsap.set(overlay, { autoAlpha: 0 });
			lenis?.start();
			ScrollTrigger.refresh();
			return;
		}

		const inlineDirection = document.documentElement.dir === 'rtl' ? -1 : 1;
		lenis?.scrollTo(0, { force: true });
		gsap.set('.site-header', { autoAlpha: 0 });
		gsap.set(pageStage, { height: '90svh' });
		gsap.set(mainScroller, {
			xPercent: 100 * inlineDirection,
			scale: 0.9,
			opacity: 1,
			height: '100%',
			border: '2px solid var(--portfolio-surface)',
			borderRadius: '1.3888888889vw',
			pointerEvents: 'none'
		});
		gsap
			.timeline({
				defaults: { ease: 'power2.inOut' },
				onComplete: () => {
					introComplete = true;
					lenis?.start();
					ScrollTrigger.refresh();
				}
			})
			.to(overlay, { scale: 0.9, borderRadius: '1.3888888889vw', duration: 0.5 }, 0.8)
			.to(overlay, { xPercent: -100 * inlineDirection, duration: 0.5 }, 1.7)
			.to(mainScroller, { xPercent: 0, duration: 0.5 }, 1.7)
			.to(mainScroller, { scale: 1, borderRadius: 0, duration: 0.5 }, 2.2)
			.to(document.querySelector('.site-header'), { autoAlpha: 1, duration: 0.5 }, 2.3)
			.to(
				stage,
				{
					height: '100svh',
					duration: 0.5
				},
				2.2
			)
			.set(mainScroller, { border: 'none', pointerEvents: 'auto' }, 2.7)
			.set(overlay, { autoAlpha: 0 }, 2.2);
	}

	function scrollToContact(): void {
		window.setTimeout(() => {
			lenis?.scrollTo('#contact', {
				duration: 1.5,
				force: true,
				easing: (progress) => Math.min(1, 1.001 - 2 ** (-10 * progress)),
				onComplete: () => lenis?.start()
			});
		}, 850);
	}

	function toggleSiteAudio(enabled: boolean): void {
		siteAudioEnabled = enabled;
	}

</script>

<InteractionProvider soundEnabled={siteAudioEnabled}>
	<Background />
	<a class="skip-link" href="#main-content">{m.skip_to_content()}</a>
	<Navigation
		open={menuOpen}
		ready={introComplete}
		stage={pageStage}
		{lenis}
		siteAudioEnabled={siteAudioEnabled}
		onToggle={(open) => (menuOpen = open)}
		onToggleAudio={toggleSiteAudio}
		onContact={scrollToContact}
	/>
	<div id="layout" class="page-stage" bind:this={pageStage}>
		<FluidField />
		<main
			id="main-content"
			class="main-content"
			data-projects-ready={introComplete && !routeLoading ? 'true' : 'false'}
			bind:this={mainScroller}
		>
			<div id="mainContainer" class="main-container" bind:this={mainContainer}>
				{@render children?.()}
				<PortfolioFooter {lenis} />
				<NextPageTransition {lenis} {nextPage} />
			</div>
		</main>
	</div>
	<div id="scrollbar" class="scrollbar" aria-hidden="true">
		<span bind:this={scrollbarThumb} class="scrollbar-thumb"></span>
	</div>
	<Loader
		bind:overlay={loaderOverlay}
		navigating={routeLoading}
		onProgressComplete={handleIntroProgressComplete}
	/>
	<Toaster />
</InteractionProvider>

<style>
	.page-stage {
		position: relative;
		z-index: var(--portfolio-layer-page);
		width: 100%;
		height: 100svh;
		overflow: hidden;
		transform-origin: center center;
	}

	.page-stage::before {
		position: fixed;
		z-index: var(--portfolio-layer-noise);
		top: 0;
		inset-inline-start: 0;
		width: calc(100% + 20rem);
		height: calc(100% + 20rem);
		background-image: url('/other/noise.png');
		content: '';
		opacity: 0.65;
		pointer-events: none;
		animation: noise 1s steps(2) infinite;
	}

	.main-content {
		position: absolute;
		z-index: var(--portfolio-layer-content);
		inset: 0;
		width: 100%;
		height: 100svh !important;
		max-height: 100svh;
		overflow: hidden;
		transform-origin: center center;
	}

	.main-container {
		width: 100%;
		height: auto;
		min-height: 100svh;
	}

	.scrollbar {
		position: fixed;
		z-index: var(--portfolio-layer-scrollbar);
		top: 10svh;
		inset-inline-end: 1vw;
		width: 0.25vw;
		height: 80svh;
		border-radius: 0.15vw;
		background: color-mix(in srgb, var(--portfolio-surface) 10%, transparent);
		mix-blend-mode: difference;
		opacity: 0;
		pointer-events: none;
	}

	.scrollbar-thumb {
		position: absolute;
		top: 0;
		inset-inline-start: 0;
		width: 100%;
		height: 6svh;
		border-radius: 0.15vw;
		background: var(--portfolio-surface);
	}

	.skip-link {
		position: fixed;
		z-index: var(--portfolio-layer-accessibility);
		inset-block-start: 1rem;
		inset-inline-start: 1rem;
		transform: translateY(-160%);
		border-radius: var(--radius-md);
		background: var(--foreground);
		padding: 0.75rem 1rem;
		color: var(--background);
		font-size: 0.875rem;
		transition: transform var(--motion-fast) var(--motion-ease-standard);
	}

	.skip-link:focus {
		transform: translateY(0);
	}

	@media (max-width: 811px) {
		.scrollbar {
			width: 0.65vw;
		}
	}

	@keyframes noise {
		0% {
			transform: translate(0, 0);
		}

		25% {
			transform: translate(-2%, 1%);
		}

		50% {
			transform: translate(1%, -2%);
		}

		75% {
			transform: translate(-1%, 2%);
		}

		100% {
			transform: translate(0, 0);
		}
	}
</style>
