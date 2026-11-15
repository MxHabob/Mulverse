<script lang="ts">
	import { page } from '$app/state';
	import { onDestroy } from 'svelte';
	import { gsap } from 'gsap';
	import { mulverse } from '@mulverse/content/company';
	import type Lenis from 'lenis';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, setLocale } from '#lib/paraglide/runtime.js';
	import CtaButton from './cta-button.svelte';
	import SiteMusicToggle from './site-music-toggle.svelte';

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
		{ title: m.nav_home(), href: '/' },
		{ title: m.nav_about(), href: '/about' },
		{ title: m.nav_projects(), href: '/p' },
		{ title: m.nav_contact() }
	];

	const socialLinks: MenuLink[] = mulverse.socialLinks
		.filter((link) => link.name !== 'Website')
		.map((link) => ({ title: link.name, href: link.url }));
	const communityLink = mulverse.socialLinks.find((link) => link.name === 'Discord');
	const labUrl = 'https://lab.mulverse.com/';
	const targetLocale = getLocale() === 'en' ? 'ar' : 'en';
	const targetLanguageName = targetLocale === 'ar' ? m.language_arabic() : m.language_english();

	let menu = $state<HTMLElement | null>(null);
	let header = $state<HTMLElement | null>(null);
	let timeline: gsap.core.Timeline | undefined;

	const themeStorageKey = 'mulverse-theme';

	function openMenu(): void {
		if (!ready) return;
		onToggle(true);
		lenis?.stop();
	}

	function closeMenu(): void {
		onToggle(false);
		lenis?.start();
	}

	function switchLanguage(): void {
		setLocale(targetLocale);
	}

	function toggleTheme(): void {
		const root = document.documentElement;
		localStorage.setItem(themeStorageKey, root.classList.toggle('dark') ? 'dark' : 'light');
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

	function isActiveLink(link: MenuLink): boolean {
		if (!link.href) return false;
		if (link.href === '/p') {
			return page.url.pathname === link.href || page.url.pathname.startsWith(`${link.href}/`);
		}
		return page.url.pathname === link.href;
	}

	$effect(() => {
		if (!menu || !header || !stage || !ready) return;

		if (!timeline) {
			const menuItems = menu.querySelectorAll<HTMLElement>('.menu-list, .menu-list-item');
			const fluidCanvas = document.getElementById('fluidCanvas');
			const scrollbar = document.getElementById('scrollbar');
			const isMobile = window.matchMedia('(max-width: 811px)').matches;
			const inlineDirection = document.documentElement.dir === 'rtl' ? -1 : 1;

			gsap.set(menu, { pointerEvents: 'none', autoAlpha: 0 });
			gsap.set(menuItems, { xPercent: -inlineDirection * 100 });
			timeline = gsap
				.timeline({ paused: true, defaults: { duration: 0.92, ease: 'expo.inOut' } })
				.to(menu, { autoAlpha: 1, stagger: 0.01, pointerEvents: 'auto' }, 0)
				.to(fluidCanvas, { duration: 0, opacity: 0 }, 0)
				.to(menuItems, { xPercent: 0, stagger: 0.016, pointerEvents: 'auto' }, 0)
				.to(
					'main',
					{
						borderRadius: '1.3888888889vw',
						border: '2px solid var(--portfolio-surface)',
						scale: 0.9,
						pointerEvents: 'none',
						x: `${-inlineDirection * 40}vw`
					},
					0
				)
				.to(stage, { opacity: isMobile ? 0.05 : 0.3, height: '90svh' }, 0)
				.to(scrollbar, { opacity: 0, x: `${-inlineDirection * 45}vw`, scale: 0.9 }, 0)
				.to(
					header,
					{
						autoAlpha: 0,
						x: `${-inlineDirection * 100}vw`,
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
			<h2 class="menu-list-heading">{m.footer_sitemap()}</h2>
			{#each sitemapLinks as link (link.title)}
				<div class="menu-list-item" class:menu-list-item-active={isActiveLink(link)}>
					{#if link.href !== undefined}
						<a href={link.href} aria-label={m.nav_go_to({ label: link.title })} data-sveltekit-reset="false">
							<span>{link.title}</span>
						</a>
					{:else}
						<span
							role="button"
							tabindex="0"
							onclick={goToBottom}
							onkeydown={handleContactKeydown}>{m.nav_contact()}</span
						>
					{/if}
				</div>
			{/each}
			<a
				class="lab-menu-cta"
				href={labUrl}
				aria-label={m.nav_open_lab()}
				target="_blank"
				rel="noopener noreferrer"
			>
				<span class="lab-menu-cta-label">{m.nav_lab()}</span>
				<span class="lab-menu-cta-icon" aria-hidden="true">
					<svg viewBox="0 0 24 24">
						<path d="M8 16 16 8M9 8h7v7" />
					</svg>
				</span>
			</a>
		</div>

		<div class="menu-list">
			<div class="menu-list-item" role="presentation">
				<a
					href={communityLink?.url ?? mulverse.socialLinks[0].url}
					aria-label={m.nav_join_community_aria()}
					target="_blank"
					rel="noopener noreferrer"
					data-sveltekit-reset="false"
				>
					<span>{m.nav_join_community()}</span>
				</a>
			</div>
		</div>

		<div class="menu-list">
			<h2 class="menu-list-heading">{m.footer_follow_mulverse()}</h2>
			{#each socialLinks as link (link.title)}
				<div class="menu-list-item">
					<a
						href={link.href}
						aria-label={m.nav_follow_on({ label: link.title })}
						target="_blank"
						rel="noopener noreferrer"
						data-sveltekit-reset="false"
					>
						<span>{link.title}</span>
					</a>
				</div>
			{/each}
		</div>

		<button class="menu-close" type="button" aria-label={m.nav_close_menu()} onclick={closeMenu}>
			<p>&#10005;</p>
		</button>
	</div>
</nav>

<header
	bind:this={header}
	class="site-header"
	style="--menuColor: #28282b"
>
	<div class="inner-header">
		<a href="/" aria-label={m.nav_go_home()} data-sveltekit-reset="false" onclick={goToTop}>
			<h4 class="wordmark-title">{mulverse.name}</h4>
		</a>

		<div class="right-container">
			<button
				class="language-switch"
				type="button"
				aria-label={m.nav_language_switch({ language: targetLanguageName })}
				onclick={switchLanguage}
			>
				{targetLanguageName}
			</button>
			<button
				class="theme-toggle"
				type="button"
				aria-label={m.nav_theme_toggle()}
				title={m.nav_theme_toggle()}
				onclick={toggleTheme}
			>
				<svg class="sun-icon" viewBox="0 0 24 24" aria-hidden="true">
					<circle cx="12" cy="12" r="4" />
					<path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
				</svg>
				<svg class="moon-icon" viewBox="0 0 24 24" aria-hidden="true">
					<path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" />
				</svg>
			</button>
			<SiteMusicToggle />
			<div class="contact-cta">
				<CtaButton
					href="mailto:hello@mulverse.com"
					label={m.nav_lets_talk()}
				/>
			</div>

			<button
				class="menu-button p-xs"
				type="button"
				aria-label={m.nav_open_menu()}
				aria-expanded={open}
				aria-controls="menu"
				onclick={openMenu}
			>
				<span class="perspective-root">
					<span class="perspective-text p-x">
						<p>{m.nav_menu()}</p>
						<p>{m.nav_menu()}</p>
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
		--black: var(--portfolio-ink);
		--menuColor: #28282b;
		--accentColor: #f9f9f9;
		--fillColor: #f2ffbd;
		--menuFontColor: #f0f4f1;
	}

	.menu {
		--black: #28282b;
		position: fixed;
		top: 0;
		inset-inline-end: 0;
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

	.menu-list-heading {
		margin: 0 0 var(--layout-columns-gap);
		color: var(--accentColor);
		font-size: var(--portfolio-type-nav);
		font-weight: var(--portfolio-weight-bold);
		line-height: var(--portfolio-leading-heading);
	}

	.menu-list-item {
		position: relative;
		width: fit-content;
		margin-bottom: var(--layout-columns-gap);
		font-weight: var(--portfolio-weight-regular);
		text-indent: 0;
		cursor: pointer;
		pointer-events: auto;
	}

	.menu-list-item::after {
		position: absolute;
		top: 89%;
		inset-inline-start: 0;
		z-index: -1;
		width: 100%;
		height: 0.375vw;
		background: var(--white);
		content: '';
		transform: scale3d(0.001, 1, 1);
		transform-origin: var(--inline-start) 50%;
		opacity: 0;
		transition:
			transform 0.3s cubic-bezier(0.2, 1, 0.3, 1),
			opacity 0.1s 0.2s linear;
	}

	.menu-list-item:hover::after {
		transform: scale3d(0.15, 1, 1);
		transform-origin: var(--inline-start) 50%;
		opacity: 1;
		transition:
			transform 0.7s cubic-bezier(0.2, 1, 0.3, 1),
			opacity 0.1s linear;
	}

	.menu-list-item.menu-list-item-active::after {
		transform: scale3d(1, 1, 1);
		transform-origin: var(--inline-start) 50%;
		opacity: 1;
		transition:
			transform 0.7s cubic-bezier(0.2, 1, 0.3, 1),
			opacity 0.1s linear;
	}

	.menu-list-item.menu-list-item-active:hover::after {
		transform: scale3d(1, 1, 1);
		transform-origin: var(--inline-start) 50%;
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
		font-size: var(--portfolio-type-menu);
		line-height: var(--portfolio-leading-heading);
	}

	.menu-list:nth-child(2) {
		display: none;
	}

	.menu-close {
		position: absolute;
		top: var(--layout-columns-gap);
		inset-inline-end: var(--layout-margin);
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
		font-size: var(--portfolio-type-label);
		line-height: 0.4;
	}

	.site-header {
		position: fixed;
		top: 0;
		inset-inline-start: 0;
		z-index: var(--portfolio-layer-navigation);
		width: 100%;
		padding: var(--portfolio-layout-padding-block) var(--layout-margin) 0;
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
		height: var(--portfolio-nav-height);
	}

	.inner-header > a,
	.right-container {
		pointer-events: auto;
	}

	.wordmark-title {
		margin: 0;
		color: var(--black);
		font-size: var(--portfolio-type-nav);
		font-weight: var(--portfolio-weight-bold);
		line-height: var(--portfolio-leading-heading);
	}

	.right-container {
		position: relative;
		display: flex;
		align-items: center;
		gap: calc(var(--layout-columns-gap) * 0.75);
	}

	.contact-cta :global(.btn-posnawr) {
		height: var(--portfolio-nav-height);
		padding-inline: clamp(1.25rem, 1.6vw, 1.75rem);
	}

	.contact-cta :global(.label-classic) {
		font-size: clamp(0.75rem, 0.9vw, 0.95rem);
	}

	.language-switch {
		border: 0;
		padding: 0;
		background: transparent;
		color: var(--black);
		font-size: var(--portfolio-type-label);
		letter-spacing: var(--portfolio-tracking-label);
		font-weight: var(--portfolio-weight-medium);
		text-decoration: none;
		cursor: pointer;
	}

	.theme-toggle {
		display: grid;
		width: var(--portfolio-nav-height);
		height: var(--portfolio-nav-height);
		flex: 0 0 auto;
		place-items: center;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--background);
		color: var(--foreground);
		cursor: pointer;
		transition:
			background-color var(--motion-standard) var(--motion-ease-standard),
			color var(--motion-standard) var(--motion-ease-standard);
	}

	.theme-toggle:hover {
		background: var(--accent);
		color: var(--accent-foreground);
	}

	.theme-toggle svg {
		width: 54%;
		height: 54%;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.7;
	}

	.theme-toggle .moon-icon {
		display: none;
	}

	:global(.dark) .theme-toggle .sun-icon {
		display: none;
	}

	:global(.dark) .theme-toggle .moon-icon {
		display: block;
	}

	.lab-menu-cta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 4.6vw;
		gap: var(--layout-columns-gap);
		margin-block-start: calc(var(--layout-columns-gap) * 1.5);
		padding: 0.7vw 1vw;
		border: 1px solid color-mix(in srgb, var(--fillColor) 32%, transparent);
		border-inline-start: 3px solid var(--fillColor);
		border-radius: calc(var(--layout-columns-gap) * 0.35);
		background: color-mix(in srgb, var(--fillColor) 8%, transparent);
		color: var(--white);
		font-size: var(--portfolio-type-menu);
		font-weight: var(--portfolio-weight-semibold);
		text-decoration: none;
		transition:
			background-color 0.25s ease,
			border-color 0.25s ease,
			transform 0.25s ease;
	}

	.lab-menu-cta:hover {
		transform: translateY(-2px);
		border-color: var(--fillColor);
		background: color-mix(in srgb, var(--fillColor) 14%, transparent);
	}

	.lab-menu-cta:focus-visible {
		outline: 2px solid var(--fillColor);
		outline-offset: 3px;
	}

	.lab-menu-cta-icon {
		display: grid;
		width: 2.7vw;
		height: 2.7vw;
		flex: 0 0 auto;
		place-items: center;
		border-radius: 50%;
		background: var(--fillColor);
		color: var(--black);
		transition: transform 0.25s ease;
	}

	.lab-menu-cta-icon svg {
		width: 1.1vw;
		height: 1.1vw;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.8;
		transform: scaleX(var(--inline-direction));
		transition: transform 0.25s ease;
	}

	.lab-menu-cta:hover .lab-menu-cta-icon {
		transform: scale(1.08);
	}

	.lab-menu-cta:hover svg {
		transform: translateX(calc(var(--inline-direction) * 0.12em))
			scaleX(var(--inline-direction));
	}

	.menu-button {
		height: var(--portfolio-nav-height);
		padding-inline: clamp(1rem, 1.3vw, 1.5rem);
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
		font-size: var(--portfolio-type-label);
		font-weight: var(--portfolio-weight-medium);
		line-height: var(--portfolio-leading-heading);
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

		.menu-list-heading {
			font-size: var(--portfolio-type-nav);
			line-height: var(--portfolio-leading-heading);
		}

		.menu-list:nth-child(2) {
			display: block;
		}

		.menu-list:nth-child(3) {
			display: none;
		}

		.menu-list-item span {
			font-size: var(--portfolio-type-menu);
			line-height: var(--portfolio-leading-heading);
		}

		.menu-close {
			width: 6vw;
			height: 6vw;
		}

		.menu-close p {
			font-size: var(--portfolio-type-label);
		}

		.inner-header {
			height: var(--portfolio-nav-height);
		}

		.wordmark-title {
			font-size: var(--portfolio-type-nav);
			line-height: var(--portfolio-leading-heading);
		}

		.contact-cta {
			display: none;
		}

		.language-switch {
			font-size: var(--portfolio-type-label);
		}

		.right-container {
			gap: calc(var(--layout-columns-gap) * 0.45);
		}

		.lab-menu-cta {
			min-height: 12vw;
			padding: 1.2vw 2.2vw;
			font-size: var(--portfolio-type-menu);
		}

		.lab-menu-cta-icon {
			width: 8vw;
			height: 8vw;
		}

		.lab-menu-cta-icon svg {
			width: 3.4vw;
			height: 3.4vw;
		}

		.menu-button {
			height: var(--portfolio-nav-height);
			padding-inline: 3vw;
		}

		.perspective-text {
			padding: 0 3vw;
		}

		.perspective-text p {
			font-size: var(--portfolio-type-label);
		}
	}
</style>
