<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { portfolioProjects } from './portfolio-data.js';
	import type Lenis from 'lenis';

	type Props = {
		open: boolean;
		stage: HTMLElement | undefined;
		lenis: Lenis | null;
		onToggle: (open: boolean) => void;
		onContact: () => void;
	};

	let { open, stage, lenis, onToggle, onContact }: Props = $props();
	let menu: HTMLElement;
	let timeline = $state.raw<gsap.core.Timeline | undefined>(undefined);

	const primaryLinks = [
		{ label: 'Home', href: '/' },
		{ label: 'About me', href: '/about' },
		{ label: 'Projects', href: '/projects' }
	];
	const socialLinks = [
		{ label: 'Github', href: 'https://github.com/Giats2498' },
		{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/giats' },
		{ label: 'Instagram', href: 'https://www.instagram.com/giats_/' },
		{ label: 'Twitter', href: 'https://twitter.com/Giats_' }
	];

	function closeMenu(): void {
		onToggle(false);
	}

	onMount(() => {
		const onKeyDown = (event: KeyboardEvent): void => {
			if (event.key === 'Escape') closeMenu();
		};
		window.addEventListener('keydown', onKeyDown);

		return () => {
			window.removeEventListener('keydown', onKeyDown);
			timeline?.kill();
			timeline = undefined;
		};
	});

	$effect(() => {
		let activeTimeline = timeline;
		if (!activeTimeline && stage) {
			const header = document.querySelector<HTMLElement>('.site-header');
			const items = menu.querySelectorAll<HTMLElement>('.menu-list-item');
			gsap.set(menu, { autoAlpha: 0, pointerEvents: 'none' });
			gsap.set(items, { x: '-100%' });
			activeTimeline = gsap
				.timeline({ paused: true, defaults: { duration: 0.92, ease: 'expo.inOut' } })
				.to(menu, { autoAlpha: 1, pointerEvents: 'auto' }, 0)
				.to(items, { x: 0, stagger: 0.016, pointerEvents: 'auto' }, 0)
				.to(
					stage,
					{
						x: '-40vw',
						scale: 0.9,
						border: '2px solid var(--portfolio-white)',
						borderRadius: '1.3888888889vw',
						pointerEvents: 'none'
					},
					0
				)
				.to(stage, { height: '90svh', opacity: 0.3 }, 0)
				.to('#scrollbar', { opacity: 0, right: '46vw', scale: 0.9 }, 0)
				.to(
					header,
					{
						autoAlpha: 0,
						x: '-40vw',
						scale: 0.9,
						overwrite: true
					},
					0
				);
			timeline = activeTimeline;
		}
		if (!activeTimeline) return;
		if (open) {
			lenis?.stop();
			activeTimeline.play();
		} else {
			activeTimeline.reverse();
			activeTimeline.eventCallback('onReverseComplete', () => lenis?.start());
		}
	});
</script>

<header class="site-header" class:menu-open={open}>
	<a class="wordmark" href="/" aria-label="GIATS — Home">GIATS</a>
	<div class="header-actions">
		<a class="contact-link" href="mailto:vaggelisgiats@gmail.com">Get in touch <span>↗</span></a>
		<button
			class="menu-toggle"
			type="button"
			aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
			aria-expanded={open}
			aria-controls="menu"
			onclick={() => onToggle(!open)}
		>
			<span class="menu-face"><span>Menu</span><span>Close</span></span>
		</button>
	</div>
</header>

<nav bind:this={menu} class="sidebar" id="menu" aria-label="Main navigation" aria-hidden={!open}>
	<div class="sidebar-inner">
		<div class="sidebar-column">
			<p class="sidebar-heading">Sitemap</p>
			{#each primaryLinks as link, index (link.href)}
				<div class="menu-list-item">
					<a class="sidebar-link" href={link.href} aria-label={`Go ${link.label}`} onclick={closeMenu}>
						<span>{link.label}</span>
						<span class="link-index">0{index + 1}</span>
					</a>
				</div>
			{/each}
		</div>

		<div class="sidebar-column selected-projects">
			<p class="sidebar-heading">Selected Projects</p>
			{#each portfolioProjects.filter((project) => ['project3', 'project4', 'project2'].includes(project.id)) as project, index (project.id)}
				<div class="menu-list-item">
					<a class="sidebar-link" href={`/projects/${project.id}`} onclick={closeMenu}>
						<span>{project.title.replace('Project', 'Project ')}</span>
						<span class="link-index">0{index + 4}</span>
					</a>
				</div>
			{/each}
		</div>

		<div class="sidebar-column mobile-contact">
			<p class="sidebar-heading">Say hello</p>
			<div class="menu-list-item">
				<a class="sidebar-link" href="mailto:vaggelisgiats@gmail.com" onclick={closeMenu}>
					<span>Get in touch</span>
					<span class="link-index">↗</span>
				</a>
			</div>
		</div>

		<div class="sidebar-bottom">
			<div class="sidebar-column">
				<p class="sidebar-heading">Follow Us</p>
				{#each socialLinks as link (link.label)}
					<div class="menu-list-item">
						<a class="sidebar-link" href={link.href} target="_blank" rel="noopener noreferrer" onclick={closeMenu}>
							<span>{link.label}</span>
							<span class="link-index">↗</span>
						</a>
					</div>
				{/each}
			</div>
			<div class="sidebar-column sidebar-contact">
				<p class="sidebar-heading">Have a project in mind?</p>
				<div class="menu-list-item">
					<button class="sidebar-link" type="button" onclick={onContact}>
						<span>Get in touch</span><span class="link-index">↗</span>
					</button>
				</div>
				<a class="sidebar-email" href="mailto:vaggelisgiats@gmail.com">vaggelisgiats@gmail.com</a>
			</div>
		</div>

		<button class="menu-close" type="button" aria-label="Close menu" onclick={closeMenu}>
			<span></span><span></span>
		</button>
	</div>
</nav>

<style>
	.site-header {
		position: fixed;
		z-index: var(--portfolio-layer-navigation);
		top: 0;
		left: 0;
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: space-between;
		padding: clamp(1.25rem, 3vw, 2.8rem) var(--portfolio-gutter);
		opacity: 0;
		pointer-events: none;
		transition: color 200ms ease;
	}

	.site-header.menu-open {
		color: var(--portfolio-white);
	}

	.wordmark {
		pointer-events: auto;
		font-size: clamp(1.35rem, 2.1vw, 2rem);
		font-weight: 750;
		letter-spacing: -0.07em;
	}

	.header-actions {
		display: flex;
		align-items: center;
		gap: clamp(1.5rem, 3vw, 3.5rem);
		pointer-events: auto;
	}

	.contact-link {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		font-size: 0.85rem;
		font-weight: 600;
		text-transform: uppercase;
	}

	.contact-link span {
		font-size: 1.15rem;
		transition: transform 200ms ease;
	}

	.contact-link:hover span {
		transform: translate(3px, -3px);
	}

	.menu-toggle {
		display: grid;
		height: 2.5vw;
		min-height: 2rem;
		overflow: hidden;
		align-items: center;
		border: 0;
		border-radius: 9vw;
		background: var(--portfolio-ink);
		padding: 0 1.25vw;
		color: var(--portfolio-white);
		font-size: clamp(0.65rem, 0.85vw, 0.9rem);
		text-transform: uppercase;
		perspective: 500px;
	}

	.menu-face {
		position: relative;
		display: grid;
		transform-style: preserve-3d;
		transition: transform 450ms cubic-bezier(0.4, 0, 0.1, 1);
	}

	.menu-face > span:last-child {
		position: absolute;
		inset: 0;
		transform: rotateX(-90deg) translateY(50%);
		transform-origin: bottom center;
		opacity: 0;
		transition: all 450ms cubic-bezier(0.4, 0, 0.1, 1);
	}

	.menu-toggle:hover .menu-face {
		transform: rotateX(90deg);
	}

	.menu-toggle:hover .menu-face > span:first-child {
		transform: translateY(-100%);
		opacity: 0;
	}

	.menu-toggle:hover .menu-face > span:last-child {
		opacity: 1;
	}

	.sidebar {
		position: fixed;
		z-index: 3;
		inset: 0 0 0 auto;
		width: 40vw;
		overflow: hidden;
		background: var(--portfolio-ink);
		color: var(--portfolio-white);
		visibility: hidden;
	}

	.sidebar-inner {
		position: relative;
		display: flex;
		height: 100%;
		flex-direction: column;
		justify-content: space-between;
		overflow-y: auto;
		padding: clamp(5rem, 7vw, 7rem) clamp(2rem, 4vw, 4.5rem) 2rem;
		scrollbar-width: none;
	}

	.sidebar-inner::-webkit-scrollbar {
		display: none;
	}

	.sidebar-column {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: clamp(0.65rem, 1.15vw, 1.25rem);
		margin-bottom: clamp(2rem, 4vw, 4rem);
	}

	.sidebar > .sidebar-inner > .sidebar-column:first-child,
	.sidebar > .sidebar-inner > .selected-projects {
		margin-bottom: 1rem;
	}

	.sidebar-heading {
		margin-bottom: 0.45rem;
		color: #bdc2bd;
		font-size: clamp(0.85rem, 1.3vw, 1.35rem);
		font-weight: 700;
	}

	.menu-list-item {
		position: relative;
		width: fit-content;
		max-width: 100%;
		overflow: hidden;
		transform: translateX(-100%);
	}

	.sidebar-link {
		position: relative;
		display: inline-flex;
		align-items: flex-start;
		gap: 0.5rem;
		border: 0;
		background: transparent;
		padding: 0;
		color: inherit;
		font-size: clamp(1.05rem, 1.9vw, 2rem);
		font-weight: 450;
		text-align: left;
		cursor: pointer;
	}

	.sidebar-link::after {
		position: absolute;
		right: 0;
		bottom: 0.02em;
		left: 0;
		height: 0.11em;
		background: currentColor;
		content: '';
		transform: scaleX(0);
		transform-origin: left center;
		transition: transform 650ms cubic-bezier(0.2, 1, 0.3, 1);
	}

	.sidebar-link:hover::after,
	.sidebar-link:focus-visible::after {
		transform: scaleX(1);
	}

	.link-index {
		margin-top: 0.3em;
		font-size: 0.58em;
	}

	.sidebar-bottom {
		display: grid;
		grid-template-columns: 1fr 1.35fr;
		gap: 1rem;
	}

	.sidebar-bottom .sidebar-column {
		margin-bottom: 0;
	}

	.sidebar-bottom .sidebar-link {
		font-size: clamp(0.85rem, 1.25vw, 1.3rem);
	}

	.sidebar-email {
		margin-top: 0.6rem;
		font-size: clamp(0.7rem, 0.9vw, 0.95rem);
		overflow-wrap: anywhere;
	}

	.mobile-contact {
		display: none;
	}

	.menu-close {
		position: fixed;
		top: clamp(1.5rem, 3vw, 3rem);
		right: clamp(1.5rem, 3vw, 3rem);
		z-index: 1;
		display: grid;
		width: clamp(2.5rem, 3vw, 3rem);
		aspect-ratio: 1;
		place-content: center;
		gap: 0.28rem;
		border: 1px solid currentColor;
		border-radius: 50%;
		background: transparent;
		color: inherit;
		cursor: pointer;
	}

	.menu-close span {
		width: 0.85rem;
		height: 1px;
		background: currentColor;
	}

	.menu-close span:first-child {
		transform: translateY(1px) rotate(45deg);
	}

	.menu-close span:last-child {
		transform: translateY(-1px) rotate(-45deg);
	}

	@media (max-width: 811px) {
		.sidebar {
			width: 100vw;
		}

		.contact-link {
			display: none;
		}

		.menu-toggle {
			height: 6vw;
			padding: 0 3vw;
		}

		.sidebar-inner {
			padding: 5.5rem var(--portfolio-gutter) 2rem;
		}

		.sidebar-column {
			gap: 0.55rem;
			margin-bottom: 1.5rem;
		}

		.sidebar-heading {
			font-size: 1.15rem;
		}

		.sidebar-link {
			font-size: clamp(1.2rem, 5vw, 1.8rem);
		}

		.sidebar-bottom {
			grid-template-columns: 1fr 1.5fr;
			margin-top: 1rem;
		}

		.sidebar-bottom .sidebar-link {
			font-size: 1rem;
		}

		.selected-projects,
		.sidebar-contact {
			display: none;
		}

		.mobile-contact {
			display: flex;
		}

		.menu-close {
			top: 1.5rem;
			right: var(--portfolio-gutter);
			width: 2.25rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sidebar-link::after,
		.menu-face,
		.menu-face > span:last-child,
		.contact-link span {
			transition: none;
		}
	}
</style>
