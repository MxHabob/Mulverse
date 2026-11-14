<script lang="ts">
	import { page } from '$app/state';
	import { onDestroy } from 'svelte';
	import { gsap } from 'gsap';
	import type Lenis from 'lenis';
	import CtaButton from './cta-button.svelte';

	type MenuLink = {
		title: string;
		href?: string;
	};

	type Props = {
		open: boolean;
		ready: boolean;
		stage: HTMLElement | null;
		lenis: Lenis | null;
		onToggle: (open: boolean) => void;
		onContact: () => void;
	};

	let { open, ready, stage, lenis, onToggle, onContact }: Props = $props();

	const sitemapLinks: MenuLink[] = [
		{ title: 'Home', href: '/' },
		{ title: 'About me', href: '/about' },
		{ title: 'Projects', href: '/projects' },
		{ title: 'Contact' }
	];

	const projectLinks: MenuLink[] = [
		{ title: 'Project 3', href: '/projects/project3' },
		{ title: 'Project 4', href: '/projects/project4' },
		{ title: 'Project 2', href: '/projects/project2' }
	];

	const socialLinks: MenuLink[] = [
		{ title: 'Github', href: 'https://github.com/Giats2498' },
		{ title: 'LinkedIn', href: 'https://www.linkedin.com/in/giats' },
		{ title: 'Instagram', href: 'https://www.instagram.com/giats_/' },
		{ title: 'Twitter', href: 'https://twitter.com/Giats_' }
	];

	let menu = $state<HTMLElement | null>(null);
	let header = $state<HTMLElement | null>(null);
	let timeline: gsap.core.Timeline | undefined;

	function openMenu(): void {
		if (!ready) return;
		onToggle(true);
		lenis?.stop();
	}

	function closeMenu(): void {
		onToggle(false);
		lenis?.start();
	}

	function goToBottom(): void {
		onToggle(false);
		onContact();
	}

	function goToTop(): void {
		if (page.url.pathname !== '/') return;
		lenis?.scrollTo(0, {
			duration: 1.5,
			force: true,
			easing: (value: number) => Math.min(1, 1.001 - Math.pow(2, -10 * value)),
			onComplete: () => lenis?.start()
		});
	}

	function handleContactKeydown(event: KeyboardEvent): void {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			goToBottom();
		}
	}

	$effect(() => {
		if (!menu || !header || !stage || !ready) return;

		if (!timeline) {
			const menuItems = menu.querySelectorAll<HTMLElement>('.menu-list:first-child, .menu-list-item');
			const fluidCanvas = document.getElementById('fluidCanvas');
			const scrollbar = document.getElementById('scrollbar');
			const isMobile = window.matchMedia('(max-width: 811px)').matches;

			gsap.set(menu, { pointerEvents: 'none', autoAlpha: 0 });
			gsap.set(menuItems, { x: '-100%' });
			timeline = gsap
				.timeline({ paused: true, defaults: { duration: 0.92, ease: 'expo.inOut' } })
				.to(menu, { autoAlpha: 1, stagger: 0.01, pointerEvents: 'auto' }, 0)
				.to(fluidCanvas, { duration: 0, opacity: 0 }, 0)
				.to(menuItems, { x: 0, stagger: 0.016, pointerEvents: 'auto' }, 0)
				.to(
					'main',
					{
						borderRadius: '1.3888888889vw',
						border: '2px solid #f0f4f1',
						scale: 0.9,
						pointerEvents: 'none',
						left: '-40vw'
					},
					0
				)
				.to(stage, { opacity: isMobile ? 0.05 : 0.3, height: '90svh' }, 0)
				.to(scrollbar, { opacity: 0, right: '46vw', scale: 0.9 }, 0)
				.to(
					header,
					{
						autoAlpha: 0,
						left: '-40vw',
						top: isMobile ? '6vw' : '3vw',
						scale: 0.9,
						overwrite: true
					},
					0
				);
		}

		if (open) timeline.play();
		else if (timeline.isActive() || timeline.progress() > 0) timeline.reverse();
	});

	onDestroy(() => timeline?.kill());
</script>

<nav bind:this={menu} class="menu" id="menu">
	<div class="menu-wrapper layout-block-inner">
		<div class="menu-list">
			{#each sitemapLinks as link (link.title)}
				<div class="menu-list-item" class:menu-list-item-active={page.url.pathname === link.href}>
					{#if link.href !== undefined}
						<a href={link.href} aria-label={`Go ${link.title}`} data-sveltekit-reset="false">
							<span>{link.title}</span>
						</a>
					{:else}
						<span
							role="button"
							tabindex="0"
							onclick={goToBottom}
							onkeydown={handleContactKeydown}>Contact</span
						>
					{/if}
				</div>
			{/each}
		</div>

		<div class="menu-list">
			{#each projectLinks as link (link.title)}
				<div class="menu-list-item">
					<a href={link.href} aria-label={`Go ${link.title}`} data-sveltekit-reset="false">
						<span>{link.title}</span>
					</a>
				</div>
			{/each}
		</div>

		<div class="menu-list">
			<div class="menu-list-item" role="presentation">
				<a href="mailto:vaggelisgiats@gmail.com" aria-label="Send email" data-sveltekit-reset="false">
					<span>GET IN TOUCH</span>
				</a>
			</div>
		</div>

		<div class="menu-list">
			{#each socialLinks as link (link.title)}
				<div class="menu-list-item">
					<a
						href={link.href}
						aria-label={`Find me on ${link.title}`}
						target="_blank"
						rel="noopener noreferrer"
						data-sveltekit-reset="false"
					>
						<span>{link.title}</span>
					</a>
				</div>
			{/each}
		</div>

		<button class="menu-close" type="button" onclick={closeMenu}>
			<p>&#10005;</p>
		</button>
	</div>
</nav>

<header
	bind:this={header}
	class="site-header"
	style={`--menuColor: ${page.url.pathname === '/projects/project3' ? '#ffd400' : '#28282b'}`}
>
	<div class="inner-header">
		<a href="/" aria-label="Go home" data-sveltekit-reset="false" onclick={goToTop}>
			<h4 class="wordmark-title">GIATS</h4>
		</a>

		<div class="right-container">
			<div class="contact-cta">
				<CtaButton href="mailto:vaggelisgiats@gmail.com" label="GET IN TOUCH" />
			</div>

			<button
				class="menu-button p-xs"
				type="button"
				aria-label="Open Menu"
				aria-expanded={false}
				aria-controls="menu"
				onclick={openMenu}
			>
				<span class="perspective-root">
					<span class="perspective-text p-x">
						<p>Menu</p>
						<p>Menu</p>
					</span>
				</span>
			</button>
		</div>
	</div>
</header>

<style>
	.menu,
	.site-header {
		--layout-columns-gap: var(--portfolio-layout-columns-gap);
		--layout-margin: var(--portfolio-layout-margin);
		--white: #f0f4f1;
		--black: #28282b;
		--menuColor: #28282b;
		--accentColor: #f9f9f9;
		--fillColor: #f2ffbd;
		--menuFontColor: #f0f4f1;
	}

	.menu {
		position: fixed;
		top: 0;
		right: 0;
		z-index: calc(var(--portfolio-layer-navigation) - 1);
		width: 40vw;
		height: 100%;
		overflow: hidden;
		opacity: 0;
		visibility: hidden;
		pointer-events: none;
	}

	.menu-wrapper {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		width: 100%;
		height: inherit;
		overflow-y: scroll;
		padding-top: calc(var(--layout-columns-gap) * 2);
		padding-bottom: calc(var(--layout-columns-gap) * 2);
		color: var(--white);
		scrollbar-width: none;
	}

	.menu-wrapper::-webkit-scrollbar {
		display: none;
	}

	.menu-list {
		position: relative;
		margin-bottom: calc(var(--layout-columns-gap) * 2);
		counter-reset: menu-list;
	}

	.menu-list:nth-child(2) {
		counter-reset: menu-list-2 4;
	}

	.menu-list::before {
		position: relative;
		display: inline-block;
		margin-bottom: var(--layout-columns-gap);
		color: var(--accentColor);
		font-size: 2.3vw;
		font-weight: 550;
		line-height: 130%;
	}

	.menu-list:nth-child(1)::before {
		content: 'Sitemap';
		font-weight: 700;
	}

	.menu-list:nth-child(2)::before {
		content: 'Selected Projects';
		font-weight: 700;
	}

	.menu-list:nth-child(4)::before {
		content: 'Follow Us';
		font-weight: 700;
	}

	.menu-list-item {
		position: relative;
		width: fit-content;
		margin-bottom: var(--layout-columns-gap);
		font-weight: 450;
		text-indent: 0;
		cursor: pointer;
		pointer-events: auto;
	}

	.menu-list-item::after {
		position: absolute;
		top: 89%;
		left: 0;
		z-index: -1;
		width: 100%;
		height: 0.375vw;
		background: var(--white);
		content: '';
		transform: scale3d(0.001, 1, 1);
		transform-origin: 0% 50%;
		opacity: 0;
		transition:
			transform 0.3s cubic-bezier(0.2, 1, 0.3, 1),
			opacity 0.1s 0.2s linear;
	}

	.menu-list-item:hover::after {
		transform: scale3d(0.15, 1, 1);
		transform-origin: 0% 50%;
		opacity: 1;
		transition:
			transform 0.7s cubic-bezier(0.2, 1, 0.3, 1),
			opacity 0.1s linear;
	}

	.menu-list-item.menu-list-item-active::after {
		transform: scale3d(1, 1, 1);
		transform-origin: 0% 50%;
		opacity: 1;
		transition:
			transform 0.7s cubic-bezier(0.2, 1, 0.3, 1),
			opacity 0.1s linear;
	}

	.menu-list-item.menu-list-item-active:hover::after {
		transform: scale3d(1, 1, 1);
		transform-origin: 0% 50%;
		opacity: 1;
		transition:
			transform 0.7s cubic-bezier(0.2, 1, 0.3, 1),
			opacity 0.1s linear;
	}

	.menu-list-item a,
	.menu-list-item > span {
		color: var(--white);
		text-decoration: none;
	}

	.menu-list-item span {
		display: block;
		font-size: 1.9vw;
		line-height: 1.15;
	}

	.menu-list:nth-child(3) {
		display: none;
	}

	.menu-close {
		position: absolute;
		top: var(--layout-columns-gap);
		right: var(--layout-margin);
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.5vw;
		height: 2.5vw;
		padding: 0;
		border: 1px solid var(--white);
		border-radius: 50%;
		background: transparent;
		color: var(--white);
		cursor: pointer;
	}

	.menu-close p {
		margin: 0;
		font-size: 1.2vw;
		line-height: 0.4;
	}

	.site-header {
		position: fixed;
		top: 0;
		left: 0;
		z-index: var(--portfolio-layer-navigation);
		width: 100%;
		padding: var(--layout-columns-gap) var(--layout-margin) 0;
		opacity: 0;
		pointer-events: none;
		scale: 1;
	}

	.inner-header {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		height: 3.1vw;
	}

	.inner-header > a,
	.right-container {
		pointer-events: auto;
	}

	.wordmark-title {
		margin: 0;
		color: var(--black);
		font-size: 2.3vw;
		font-weight: 750;
		line-height: 130%;
	}

	.right-container {
		display: flex;
		align-items: center;
		gap: var(--layout-columns-gap);
	}

	.menu-button {
		height: 2.5vw;
		border: 0;
		border-radius: 9vw;
		background-color: var(--menuColor);
		box-shadow:
			0 0.32vw 0.52vw #0000000a,
			0 0.12vw 0.22vw #0000000a;
	}

	.perspective-root {
		display: block;
		width: 100%;
		height: 100%;
	}

	.perspective-text {
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: center;
		width: 100%;
		height: 100%;
		padding: 0 1.25vw;
		transform-style: preserve-3d;
		transition: transform 0.45s cubic-bezier(0.4, 0, 0.1, 1);
	}

	.perspective-root:hover .perspective-text {
		transform: rotateX(90deg);
	}

	.perspective-text p {
		margin: 0;
		color: var(--menuFontColor);
		font-size: 0.85vw;
		font-weight: 550;
		line-height: 140%;
		text-transform: uppercase;
		transition: all 0.45s cubic-bezier(0.4, 0, 0.1, 1);
	}

	.perspective-text p:nth-of-type(2) {
		position: absolute;
		transform: rotateX(-90deg) translateY(50%);
		transform-origin: bottom center;
		opacity: 0;
	}

	.perspective-root:hover .perspective-text p:nth-of-type(1) {
		transform: translateY(-100%);
		opacity: 0;
	}

	.perspective-root:hover .perspective-text p:nth-of-type(2) {
		opacity: 1;
	}

	@media (max-width: 811px) {
		.menu {
			width: 100vw;
		}

		.menu-wrapper {
			padding-top: calc(var(--layout-columns-gap) * 2);
			padding-bottom: calc(var(--layout-columns-gap) * 2);
		}

		.menu-list::before {
			font-size: 5.9vw;
			line-height: 140%;
		}

		.menu-list:nth-child(3) {
			display: block;
		}

		.menu-list:nth-child(4) {
			display: none;
		}

		.menu-list-item span {
			font-size: 3.7vw;
			line-height: 140%;
		}

		.menu-close {
			width: 6vw;
			height: 6vw;
		}

		.menu-close p {
			font-size: 3.8vw;
		}

		.inner-header {
			height: 6.5vw;
		}

		.wordmark-title {
			font-size: 5.9vw;
			line-height: 140%;
		}

		.contact-cta {
			display: none;
		}

		.menu-button {
			height: 6vw;
		}

		.perspective-text {
			padding: 0 3vw;
		}

		.perspective-text p {
			font-size: 2.8vw;
		}
	}
</style>
