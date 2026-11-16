<script lang="ts">
	import { page } from '$app/state';
	import { onDestroy } from 'svelte';
	import { gsap } from 'gsap';
	import { mulverse } from '@mulverse/content/company';
	import { Button, Link, prefersReducedMotion } from '@mulverse/ui';
	import type Lenis from 'lenis';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, setLocale } from '#lib/paraglide/runtime.js';
	import CtaButton from './cta-button.svelte';
	import SiteAudioToggle from './site-audio-toggle.svelte';

	type MenuLink = {
		title: string;
		href?: string;
	};

	type Props = {
		open: boolean;
		ready: boolean;
		stage: HTMLElement | null;
		lenis: Lenis | null;
		siteAudioEnabled: boolean;
		onToggle: (open: boolean) => void;
		onToggleAudio: (enabled: boolean) => void;
		onContact: () => void;
	};

	let {
		open,
		ready,
		stage,
		lenis,
		siteAudioEnabled,
		onToggle,
		onToggleAudio,
		onContact
	}: Props = $props();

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
	let currentLocale = $state(getLocale());
	const targetLocale = $derived(currentLocale === 'en' ? 'ar' : 'en');
	const targetLanguageName = $derived(
		targetLocale === 'ar' ? m.language_arabic() : m.language_english()
	);

	let menu = $state<HTMLElement | null>(null);
	let header = $state<HTMLElement | null>(null);
	let timeline: gsap.core.Timeline | undefined;
	let isDark = $state(false);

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
		currentLocale = targetLocale;
	}

	function toggleTheme(): void {
		const root = document.documentElement;
		isDark = root.classList.toggle('dark');
		document
			.querySelector('meta[name="theme-color"]')
			?.setAttribute('content', isDark ? '#1b1a1e' : '#f5f4f6');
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
			const menuItems = menu.querySelectorAll<HTMLElement>(
				'.menu-list, .menu-list-item, .menu-appearance'
			);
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

		if (prefersReducedMotion()) {
			timeline.progress(open ? 1 : 0).pause();
		} else if (open) timeline.play();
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
						<Link
							class="menu-nav-link"
							variant="secondary"
							href={link.href}
							aria-label={m.nav_go_to({ label: link.title })}
							data-sveltekit-reset={false}
						>
							<span>{link.title}</span>
						</Link>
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
			<Link
				class="lab-menu-cta"
				variant="secondary"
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
			</Link>
		</div>

		<div class="menu-list">
			<div class="menu-list-item" role="presentation">
				<Link
					class="menu-nav-link"
					variant="secondary"
					href={communityLink?.url ?? mulverse.socialLinks[0].url}
					aria-label={m.nav_join_community_aria()}
					target="_blank"
					rel="noopener noreferrer"
					data-sveltekit-reset={false}
				>
					<span>{m.nav_join_community()}</span>
				</Link>
			</div>
		</div>

		<div class="menu-list">
			<h2 class="menu-list-heading">{m.footer_follow_mulverse()}</h2>
			{#each socialLinks as link (link.title)}
				<div class="menu-list-item">
					<Link
						class="menu-nav-link"
						variant="secondary"
						href={link.href}
						aria-label={m.nav_follow_on({ label: link.title })}
						target="_blank"
						rel="noopener noreferrer"
						data-sveltekit-reset={false}
					>
						<span>{link.title}</span>
					</Link>
				</div>
			{/each}
		</div>

		<div class="menu-appearance">
			<h2 class="menu-list-heading">{m.nav_appearance()}</h2>
			<Button
				class="menu-appearance-toggle"
				variant="outline"
				size="lg"
				aria-label={isDark ? m.nav_switch_to_light_theme() : m.nav_switch_to_dark_theme()}
				aria-pressed={isDark}
				onclick={toggleTheme}
			>
				<svg class="appearance-icon" viewBox="0 0 24 24" aria-hidden="true">
					{#if isDark}
						<path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" />
					{:else}
						<circle cx="12" cy="12" r="4" />
						<path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l-1.42-1.42m11.3-11.3-1.42-1.42" />
					{/if}
				</svg>
				<span class="appearance-label">{m.nav_appearance()}</span>
				<span class="appearance-value">
					{isDark ? m.nav_theme_dark() : m.nav_theme_light()}
				</span>
				<span class="appearance-switch" class:active={isDark} aria-hidden="true">
					<span></span>
				</span>
			</Button>
		</div>

		<Button
			class="menu-close"
			variant="outline"
			size="icon"
			aria-label={m.nav_close_menu()}
			onclick={closeMenu}
		>
			<p>&#10005;</p>
		</Button>
	</div>
</nav>

<header
	bind:this={header}
	class="site-header"
	class:has-dark-backdrop={page.route.id === '/about'}
>
	<div class="inner-header">
		<Link
			class="wordmark-link"
			variant="secondary"
			href="/"
			aria-label={m.nav_go_home()}
			data-sveltekit-reset={false}
			onclick={goToTop}
		>
			<h4 class="wordmark-title">{mulverse.name}</h4>
		</Link>

		<div class="right-container">
			<Button
				class="header-control language-switch"
				variant="outline"
				size="sm"
				aria-label={m.nav_language_switch({ language: targetLanguageName })}
				onclick={switchLanguage}
			>
				{targetLanguageName}
			</Button>
			<SiteAudioToggle enabled={siteAudioEnabled} onToggle={onToggleAudio} />
			<div class="contact-cta">
				<CtaButton
					href="mailto:hello@mulverse.com"
					label={m.nav_lets_talk()}
				/>
			</div>

			<Button
				class="header-control menu-button"
				variant="outline"
				size="sm"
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
				<span class="menu-button-dots" aria-hidden="true">
					<span></span>
					<span></span>
				</span>
			</Button>
		</div>
	</div>
</header>

<style>
	.menu,
	.site-header {
		--layout-columns-gap: var(--portfolio-layout-columns-gap);
		--layout-margin: var(--portfolio-layout-margin);
		--white: var(--portfolio-white);
		--black: var(--portfolio-ink);
		--fillColor: var(--primary);
	}

	.menu {
		--black: var(--portfolio-ink);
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

	.menu-list-item :global(.menu-nav-link),
	.menu-list-item > span {
		color: var(--white);
		text-decoration: none;
	}

	.menu-list-item :global(.menu-nav-link) {
		display: block;
		font-size: inherit;
		font-weight: inherit;
	}

	.menu-list-item :global(.menu-nav-link:hover) {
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

	:global(.menu-close) {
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

	:global(.menu-close) p {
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
		padding: clamp(12px, 1.25vw, 22px) var(--layout-margin) 0;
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

	:global(.inner-header > .wordmark-link) {
		pointer-events: auto;
	}

	:global(.wordmark-link) {
		gap: 0;
		border-radius: 0;
		color: var(--black);
		text-decoration: none;
	}

	:global(.wordmark-link:hover) {
		color: var(--black);
		text-decoration: none;
	}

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

	.site-header.has-dark-backdrop :global(.wordmark-link),
	.site-header.has-dark-backdrop :global(.wordmark-link:hover),
	.site-header.has-dark-backdrop :global(.wordmark-title) {
		color: var(--portfolio-white);
	}

	.right-container {
		position: relative;
		display: flex;
		align-items: center;
		gap: calc(var(--layout-columns-gap) * 0.75);
	}

	.contact-cta :global(.btn-posnawr) {
		height: var(--portfolio-nav-height);
		border: 1px solid var(--primary);
		border-radius: 999px;
		padding-inline: clamp(1.25rem, 1.6vw, 1.75rem);
		background-color: var(--primary);
		color: var(--primary-foreground);
		box-shadow: none;
	}

	.contact-cta :global(.label-classic) {
		font-size: clamp(0.75rem, 0.9vw, 0.95rem);
	}

	:global(.contact-cta .btn-posnawr:hover .label-classic) {
		color: var(--accent-foreground);
	}

	:global(.header-control) {
		height: var(--portfolio-nav-height);
		min-height: var(--portfolio-nav-height);
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--secondary);
		color: var(--foreground);
		box-shadow: none;
		transition:
			background-color var(--motion-standard) var(--motion-ease-standard),
			border-color var(--motion-standard) var(--motion-ease-standard),
			color var(--motion-standard) var(--motion-ease-standard),
			transform var(--motion-fast) var(--motion-ease-standard);
	}

	:global(.header-control:hover) {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--primary-foreground);
	}

	:global(.header-control:active) {
		transform: translateY(1px);
	}

	:global(.language-switch) {
		min-width: var(--portfolio-nav-height);
		padding-inline: clamp(0.8rem, 1.1vw, 1.1rem);
		font-size: var(--portfolio-type-label);
		letter-spacing: var(--portfolio-tracking-label);
		font-weight: var(--portfolio-weight-medium);
	}

	.menu-appearance {
		margin-block-start: auto;
		padding-block-start: var(--layout-columns-gap);
	}

	:global(.menu-appearance-toggle) {
		display: flex;
		width: min(100%, 24rem);
		height: auto;
		min-height: 3.5rem;
		justify-content: flex-start;
		gap: 0.8rem;
		border-color: color-mix(in srgb, var(--white) 22%, transparent);
		border-radius: 999px;
		padding: 0.6rem 1rem;
		background: color-mix(in srgb, var(--white) 6%, transparent);
		color: var(--white);
		text-align: start;
	}

	:global(.menu-appearance-toggle:hover) {
		border-color: color-mix(in srgb, var(--white) 42%, transparent);
		background: color-mix(in srgb, var(--white) 12%, transparent);
		color: var(--white);
	}

	:global(.menu-appearance-toggle .appearance-icon) {
		width: 1.15rem;
		height: 1.15rem;
		flex: 0 0 auto;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.6;
	}

	:global(.menu-appearance-toggle .appearance-label) {
		flex: 1;
		font-size: var(--portfolio-type-label);
		font-weight: var(--portfolio-weight-medium);
	}

	:global(.menu-appearance-toggle .appearance-value) {
		color: color-mix(in srgb, var(--white) 65%, transparent);
		font-size: var(--portfolio-type-meta);
	}

	.appearance-switch {
		display: flex;
		width: 2.35rem;
		height: 1.3rem;
		flex: 0 0 auto;
		align-items: center;
		border: 1px solid color-mix(in srgb, var(--white) 38%, transparent);
		border-radius: 999px;
		padding: 2px;
		background: color-mix(in srgb, var(--white) 12%, transparent);
		transition: background-color var(--motion-standard) var(--motion-ease-standard);
	}

	.appearance-switch.active {
		background: color-mix(in srgb, var(--white) 28%, transparent);
	}

	.appearance-switch span {
		width: 0.8rem;
		height: 0.8rem;
		border-radius: 50%;
		background: var(--white);
		transform: translateX(0);
		transition: transform var(--motion-standard) var(--motion-ease-standard);
	}

	.appearance-switch.active span {
		transform: translateX(calc(var(--inline-direction) * 1rem));
	}

	:global(.lab-menu-cta) {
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

	:global(.lab-menu-cta:hover) {
		transform: translateY(-2px);
		border-color: var(--fillColor);
		background: color-mix(in srgb, var(--fillColor) 14%, transparent);
	}

	:global(.lab-menu-cta:focus-visible) {
		outline: 2px solid var(--fillColor);
		outline-offset: 3px;
	}

	:global(.lab-menu-cta-icon) {
		display: grid;
		width: 2.7vw;
		height: 2.7vw;
		flex: 0 0 auto;
		place-items: center;
		border-radius: 50%;
		background: var(--fillColor);
		color: var(--primary-foreground);
		transition: transform 0.25s ease;
	}

	:global(.lab-menu-cta-icon svg) {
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

	:global(.lab-menu-cta:hover .lab-menu-cta-icon) {
		transform: scale(1.08);
	}

	:global(.lab-menu-cta:hover svg) {
		transform: translateX(calc(var(--inline-direction) * 0.12em))
			scaleX(var(--inline-direction));
	}

	:global(.menu-button) {
		height: var(--portfolio-nav-height);
		padding-inline: clamp(1rem, 1.3vw, 1.5rem);
	}

	.perspective-root {
		display: block;
		width: 100%;
		height: 100%;
	}

	.menu-button-dots {
		display: inline-flex;
		flex: 0 0 auto;
		align-items: center;
		gap: 0.22em;
		margin-inline-start: 0.45em;
	}

	.menu-button-dots span {
		width: 0.28em;
		height: 0.28em;
		border-radius: 50%;
		background: currentColor;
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
		color: currentColor;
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

		:global(.menu-close) {
			width: 6vw;
			height: 6vw;
		}

		:global(.menu-close) p {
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

		:global(.language-switch) {
			font-size: var(--portfolio-type-label);
		}

		.right-container {
			gap: calc(var(--layout-columns-gap) * 0.45);
		}

		:global(.lab-menu-cta) {
			min-height: 12vw;
			padding: 1.2vw 2.2vw;
			font-size: var(--portfolio-type-menu);
		}

		:global(.lab-menu-cta-icon) {
			width: 8vw;
			height: 8vw;
		}

		:global(.lab-menu-cta-icon svg) {
			width: 3.4vw;
			height: 3.4vw;
		}

		:global(.menu-button) {
			display: grid;
			width: var(--portfolio-nav-height);
			height: var(--portfolio-nav-height);
			min-width: var(--portfolio-nav-height);
			place-items: center;
			padding: 0;
			border-radius: 50%;
		}

		.perspective-root {
			display: none;
		}

		.menu-button-dots {
			gap: 0.25rem;
			margin: 0;
		}

		.menu-button-dots span {
			width: 0.3rem;
			height: 0.3rem;
		}

	}
</style>
