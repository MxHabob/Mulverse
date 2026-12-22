<script lang="ts">
import { page } from "$app/state";
import { goto } from "$app/navigation";
import { onDestroy, onMount } from "svelte";
import { mulverse } from "@mulverse/content/company";
import { products } from "@mulverse/content/products";
import { Button, Link, prefersReducedMotion } from "@mulverse/ui";
import type Lenis from "lenis";
import { gsap } from "#lib/motion/gsap.js";
import { scrollToSection } from "#lib/motion/scroll-manager.js";
import { m } from "#lib/paraglide/messages.js";
import { getLocale, setLocale } from "#lib/paraglide/runtime.js";
import CtaButton from "./cta-button.svelte";
import AudioToggle from "./audio-toggle.svelte";

type MenuLink = {
  title: string;
  href?: string;
  hash?: string;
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
  onContact,
}: Props = $props();

const sitemapLinks: MenuLink[] = [
  { title: m.nav_home(), href: "/" },
  { title: m.nav_products(), href: "/p" },
  { title: m.nav_about(), href: "/about" },
  { title: m.nav_contact() },
];

const socialLinks: MenuLink[] = mulverse.socialLinks
  .filter((link) => link.name !== "Website")
  .map((link) => ({ title: link.name, href: link.url }));
const communityLink = mulverse.socialLinks.find(
  (link) => link.name === "Discord",
);
const labUrl = "https://labs.mulverse.com/";
let currentLocale = $state(getLocale());
const targetLocale = $derived(currentLocale === "en" ? "ar" : "en");
const targetLanguageName = $derived(
  targetLocale === "ar"
    ? m.language_arabic_autonym()
    : m.language_english_autonym(),
);

let menu = $state<HTMLElement | null>(null);
const activeProduct = $derived(
  page.route.id === "/p/[slug]" && page.params.slug
    ? (products.find((item) => item.id === page.params.slug) ?? null)
    : null,
);
let header = $state<HTMLElement | null>(null);
let timeline: gsap.core.Timeline | undefined;
let isDark = $state(false);

onMount(() => {
  isDark = document.documentElement.classList.contains("dark");
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", isDark ? "#1b1a1e" : "#f5f4f6");
});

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
  isDark = root.classList.toggle("dark");
  try {
    window.localStorage.setItem("mulverse-theme", isDark ? "dark" : "light");
  } catch {}
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", isDark ? "#1b1a1e" : "#f5f4f6");
}

function goToBottom(): void {
  onToggle(false);
  onContact();
}

function handleAnchorNavigation(
  event: MouseEvent,
  link: { href?: string; hash?: string },
  fromDrawer = false,
): void {
  if (!link.href) return;

  if (link.hash) {
    event.preventDefault();
    if (page.url.pathname === "/") {
      if (fromDrawer) {
        closeMenu();
        window.setTimeout(() => scrollToSection(link.hash!, lenis), 260);
      } else {
        scrollToSection(link.hash, lenis);
      }
      return;
    }

    if (fromDrawer) {
      closeMenu();
    }
    void goto(link.href);
    return;
  }

  if (fromDrawer && isActiveLink(link)) {
    closeMenu();
  }
}

function goToTop(): void {
  if (page.url.pathname !== "/") return;
  if (!lenis) {
    document.getElementById("top")?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
    return;
  }
  lenis?.scrollTo(0, {
    duration: 1.5,
    force: true,
    easing: (value: number) => Math.min(1, 1.001 - Math.pow(2, -10 * value)),
    onComplete: () => lenis?.start(),
  });
}

function handleContactKeydown(event: KeyboardEvent): void {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    goToBottom();
  }
}

function isActiveLink(link: { href?: string }): boolean {
  if (!link.href) return false;
  if (link.href === "/p") {
    return (
      page.url.pathname === link.href ||
      page.url.pathname.startsWith(`${link.href}/`)
    );
  }
  return page.url.pathname === link.href;
}

$effect(() => {
  if (!menu || !header || !stage || !ready) return;

  if (!timeline) {
    const menuItems = menu.querySelectorAll<HTMLElement>(
      ".menu-list, .menu-list-item, .menu-appearance",
    );
    const fluidCanvas = document.getElementById("fluidCanvas");
    const scrollbar = document.getElementById("scrollbar");
    const isMobile = window.matchMedia("(max-width: 811px)").matches;
    const inlineDirection = document.documentElement.dir === "rtl" ? -1 : 1;

    gsap.set(menu, { pointerEvents: "none", autoAlpha: 0 });
    gsap.set(menuItems, { xPercent: -inlineDirection * 100 });
    timeline = gsap
      .timeline({
        paused: true,
        defaults: { duration: 0.92, ease: "expo.inOut" },
      })
      .to(menu, { autoAlpha: 1, stagger: 0.01, pointerEvents: "auto" }, 0)
      .to(fluidCanvas, { duration: 0, opacity: 0 }, 0)
      .to(menuItems, { xPercent: 0, stagger: 0.016, pointerEvents: "auto" }, 0)
      .to(
        "main",
        {
          borderRadius: "1.3888888889vw",
          border: "2px solid var(--canvas)",
          scale: 0.9,
          pointerEvents: "none",
          x: `${-inlineDirection * 40}vw`,
        },
        0,
      )
      .to(stage, { opacity: isMobile ? 0.05 : 0.3, height: "90svh" }, 0)
      .to(
        scrollbar,
        { opacity: 0, x: `${-inlineDirection * 45}vw`, scale: 0.9 },
        0,
      )
      .to(
        header,
        {
          autoAlpha: 0,
          x: `${-inlineDirection * 100}vw`,
          top: isMobile ? "6vw" : "3vw",
          scale: 0.9,
          overwrite: true,
        },
        0,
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
	<div class="menu-wrapper">
		<div class="menu-list">
			<div class="menu-list-header">
				<h2 class="menu-list-heading">{m.footer_sitemap()}</h2>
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
			{#each sitemapLinks as link (link.title)}
				<div class="menu-list-item" class:menu-list-item-active={isActiveLink(link)}>
					{#if link.href !== undefined}
						<Link
							class="menu-nav-link"
							variant="secondary"
							href={link.href}
							aria-label={m.nav_go_to({ label: link.title })}
							data-sveltekit-reset={false}
							onclick={(event: MouseEvent) =>
								handleAnchorNavigation(event, link, true)}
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

		<div class="menu-list menu-social-list">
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
				<span class="appearance-control">
					<span class="appearance-value">
						{isDark ? m.nav_theme_dark() : m.nav_theme_light()}
					</span>
					<span class="appearance-switch" class:active={isDark} aria-hidden="true">
						<span></span>
					</span>
				</span>
			</Button>
		</div>

	</div>
</nav>

<header
	bind:this={header}
	class="app-header"
	class:has-dark-backdrop={page.route.id === '/about'}
	class:has-product-theme={Boolean(activeProduct)}
	style={activeProduct
		? `--header-brand-accent: ${activeProduct.primary}; --header-brand-surface: ${activeProduct.secondary};`
		: undefined}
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

		{#if activeProduct}
			<a class="header-back-pill" href="/p">
				<span aria-hidden="true">←</span>
				<span>{m.project_back()}</span>
			</a>
		{/if}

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
			<AudioToggle enabled={siteAudioEnabled} onToggle={onToggleAudio} />
			<div class="contact-cta">
				<CtaButton
					href="#contact"
					label={m.nav_lets_talk()}
					onclick={(event) => {
						event.preventDefault();
						goToBottom();
					}}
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
	.app-header {
		direction: inherit;
		--layout-columns-gap: var(--layout-column-gap);
		--white: var(--foreground-inverse);
		--black: var(--foreground);
		--fillColor: var(--primary);
	}

	.menu {
		--white: var(--foreground);
		--black: var(--foreground);
		position: fixed;
		top: 0;
		inset-inline-end: 0;
		z-index: calc(var(--z-index-dropdown) - 1);
		width: 40vw;
		height: 100%;
		overflow: hidden;
		text-align: start;
		opacity: 0;
		visibility: hidden;
		pointer-events: none;
	}

	.menu-wrapper {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		justify-content: flex-start;
		box-sizing: border-box;
		width: 100%;
		height: inherit;
		overflow-y: scroll;
		gap: clamp(1.5rem, 4vh, 3rem);
		padding-block: calc(var(--nav-height) + clamp(1rem, 3vw, 2rem))
			clamp(1.5rem, 4vh, 3rem);
		padding-inline: var(--layout-margin);
		color: var(--white);
		scrollbar-width: none;
	}

	.menu-wrapper::-webkit-scrollbar {
		display: none;
	}

	.menu-list {
		position: relative;
		min-width: 0;
		counter-reset: menu-list;
	}

	.menu-social-list {
		display: flex;
		flex-direction: column;
		gap: clamp(0.35rem, 1vh, 0.75rem);
	}

	.menu-social-list .menu-list-heading {
		margin-block-end: clamp(0.35rem, 1vh, 0.75rem);
	}

	.menu-social-list .menu-list-item {
		margin-bottom: 0;
	}

	.menu-list-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--layout-columns-gap);
		margin-bottom: var(--layout-columns-gap);
	}

	.menu-list-heading {
		margin: 0;
		color: var(--muted-foreground);
		font-size: var(--text-nav);
		font-weight: var(--font-weight-bold);
		line-height: var(--leading-heading);
	}

	.menu-list-item {
		position: relative;
		width: fit-content;
		margin-bottom: var(--layout-columns-gap);
		font-weight: var(--font-weight-regular);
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
		font-size: var(--text-menu);
		line-height: var(--leading-heading);
	}

	.menu-list:nth-child(2) {
		display: none;
	}

	:global(.menu-close) {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: clamp(2rem, 2.5vw, 2.75rem);
		height: clamp(2rem, 2.5vw, 2.75rem);
		flex: 0 0 auto;
		padding: 0;
		border: 1px solid var(--white);
		border-radius: 50%;
		background: transparent;
		color: var(--white);
		cursor: pointer;
	}

	:global(.menu-close) p {
		margin: 0;
		font-size: var(--text-label);
		line-height: 0.4;
	}

	.app-header {
		position: fixed;
		top: 0;
		inset-inline-start: 0;
		z-index: var(--z-index-dropdown);
		width: 100%;
		box-sizing: border-box;
		padding: clamp(12px, 1.25vw, 22px) clamp(24px, 3.333vw, 64px) 0;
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
		height: var(--nav-height);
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
		font-size: var(--text-nav);
		font-weight: var(--font-weight-bold);
		line-height: var(--leading-heading);
	}

	.app-header.has-dark-backdrop :global(.wordmark-link),
	.app-header.has-dark-backdrop :global(.wordmark-link:hover),
	.app-header.has-dark-backdrop :global(.wordmark-title) {
		color: var(--foreground-inverse);
		transition: color 0.3s ease;
	}

	.app-header.has-dark-backdrop :global(.header-control) {
		border-color: color-mix(in srgb, var(--foreground-inverse) 30%, transparent);
		background: transparent;
		color: var(--foreground-inverse);
		transition:
			color 0.3s ease,
			border-color 0.3s ease;
	}

	.app-header.has-dark-backdrop :global(.header-control:hover) {
		border-color: var(--foreground-inverse);
		background: color-mix(in srgb, var(--foreground-inverse) 10%, transparent);
		color: var(--foreground-inverse);
	}

	.app-header.has-dark-backdrop .contact-cta :global(.btn-posnawr) {
		--black: var(--effect-fluid-background);
		border-color: var(--foreground-inverse);
		background-color: var(--foreground-inverse);
		color: var(--effect-fluid-background);
	}

	.header-back-pill {
		pointer-events: auto;
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		height: clamp(2.15rem, 2.5vw, 2.75rem);
		padding: 0 clamp(0.95rem, 1.25vw, 1.35rem);
		border-radius: 999px;
		background: var(--canvas);
		color: var(--foreground);
		border: 1px solid color-mix(in srgb, var(--foreground) 16%, transparent);
		font-family: var(--font-mono);
		font-size: var(--text-label);
		font-weight: var(--font-weight-medium);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		text-decoration: none;
		transition:
			background-color 0.2s ease,
			color 0.2s ease,
			border-color 0.2s ease,
			transform 0.2s ease;
	}

	.header-back-pill:hover {
		transform: translateY(-1px);
	}

	:global(html[dir='rtl']) .header-back-pill span:first-child {
		transform: scaleX(-1);
	}

	.app-header.has-product-theme :global(.wordmark-link),
	.app-header.has-product-theme :global(.wordmark-link:hover),
	.app-header.has-product-theme :global(.wordmark-title) {
		color: var(--header-brand-accent);
		transition: color 0.3s ease;
	}

	:global(html.dark) .app-header.has-product-theme :global(.wordmark-link),
	:global(html.dark) .app-header.has-product-theme :global(.wordmark-link:hover),
	:global(html.dark) .app-header.has-product-theme :global(.wordmark-title) {
		color: color-mix(in srgb, var(--header-brand-accent) 45%, #ffffff);
	}

	.app-header.has-product-theme .header-back-pill {
		background: color-mix(in srgb, var(--header-brand-surface) 35%, var(--canvas));
		color: var(--header-brand-accent);
		border-color: color-mix(in srgb, var(--header-brand-accent) 22%, transparent);
	}

	.app-header.has-product-theme .header-back-pill:hover {
		background: var(--header-brand-accent);
		color: #ffffff;
		border-color: var(--header-brand-accent);
	}

	.app-header.has-product-theme .contact-cta :global(.btn-posnawr) {
		--fillColor: var(--header-brand-accent);
		border-color: var(--header-brand-accent);
		background-color: var(--header-brand-accent);
		color: #ffffff;
	}

	.right-container {
		position: relative;
		display: flex;
		align-items: center;
		gap: calc(var(--layout-columns-gap) * 0.75);
	}

	.contact-cta :global(.btn-posnawr) {
		height: var(--nav-height);
		border-radius: 999px;
		padding-inline: clamp(1.25rem, 1.6vw, 1.75rem);
		box-shadow: none;
	}

	.contact-cta :global(.label-classic) {
		font-size: clamp(0.75rem, 0.9vw, 0.95rem);
	}

	:global(.header-control) {
		height: var(--nav-height);
		min-height: var(--nav-height);
		border-radius: var(--radius-full);
	}

	:global(.language-switch) {
		min-width: var(--nav-height);
		padding-inline: clamp(0.8rem, 1.1vw, 1.1rem);
		font-size: var(--text-label);
		letter-spacing: var(--tracking-label);
		font-weight: var(--font-weight-medium);
	}

	.menu-appearance {
		display: grid;
		width: min(100%, 30rem);
		align-self: flex-start;
		gap: 0.75rem;
		margin-block-start: auto;
		padding-block-start: var(--layout-columns-gap);
	}

	:global(.menu-appearance-toggle) {
		display: flex;
		width: 100%;
		height: auto;
		min-height: 4.25rem;
		align-items: center;
		justify-content: flex-start;
		gap: clamp(0.7rem, 1.3vw, 1rem);
		border-color: var(--border);
		border-radius: var(--radius-full);
		padding: 0.65rem 1.25rem;
		background: linear-gradient(
			110deg,
			color-mix(in srgb, var(--white) 8%, transparent),
			color-mix(in srgb, var(--white) 3%, transparent)
		);
		color: var(--white);
		text-align: start;
		transition:
			border-color var(--duration-normal) var(--ease-standard),
			background-color var(--duration-normal) var(--ease-standard),
			transform var(--duration-fast) var(--ease-standard);
	}

	:global(.menu-appearance-toggle:hover) {
		border-color: var(--primary);
		background: color-mix(in srgb, var(--fillColor) 10%, transparent);
		color: var(--white);
	}

	:global(.menu-appearance-toggle:focus-visible) {
		outline: 2px solid var(--ring);
		outline-offset: 3px;
	}

	:global(.menu-appearance-toggle .appearance-icon) {
		width: 1.3rem;
		height: 1.3rem;
		flex: 0 0 auto;
		fill: none;
		color: var(--fillColor);
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.6;
	}

	:global(.menu-appearance-toggle .appearance-label) {
		flex: 1;
		font-size: var(--text-label);
		font-weight: var(--font-weight-medium);
	}

	:global(.menu-appearance-toggle .appearance-control) {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex: 0 0 auto;
	}

	:global(.menu-appearance-toggle .appearance-value) {
		color: color-mix(in srgb, var(--white) 65%, transparent);
		font-size: var(--text-meta);
	}

	.appearance-switch {
		display: flex;
		width: 2.8rem;
		height: 1.55rem;
		flex: 0 0 auto;
		align-items: center;
		border: 1px solid var(--input);
		border-radius: var(--radius-full);
		padding: 2px;
		background: color-mix(in srgb, var(--white) 12%, transparent);
		transition:
			background-color var(--duration-normal) var(--ease-standard),
			border-color var(--duration-normal) var(--ease-standard);
	}

	.appearance-switch.active {
		border-color: var(--primary);
		background: var(--primary);
	}

	.appearance-switch span {
		width: 1.1rem;
		height: 1.1rem;
		border-radius: 50%;
		background: var(--white);
		transform: translateX(0);
		transition:
			background-color var(--duration-normal) var(--ease-standard),
			transform var(--duration-normal) var(--ease-standard);
	}

	.appearance-switch.active span {
		transform: translateX(calc(var(--inline-direction) * 1.45rem));
	}

	:global(.lab-menu-cta) {
		display: flex;
		align-items: center;
		justify-content: space-between;
		box-sizing: border-box;
		width: 100%;
		min-height: 4.6vw;
		gap: var(--layout-columns-gap);
		margin-block-start: calc(var(--layout-columns-gap) * 1.5);
		padding: 0.7vw 1vw;
		border: 1px solid color-mix(in srgb, var(--fillColor) 32%, transparent);
		border-inline-start: 3px solid var(--fillColor);
		border-radius: calc(var(--layout-columns-gap) * 0.35);
		background: color-mix(in srgb, var(--fillColor) 8%, transparent);
		color: var(--white);
		font-size: var(--text-menu);
		font-weight: var(--font-weight-semibold);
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
		height: var(--nav-height);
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
		font-size: var(--text-label);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-heading);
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
		.app-header {
			padding: 12px 16px 0;
		}

		.menu {
			width: 100vw;
		}

		.menu-wrapper {
			padding-block-start: calc(var(--nav-height) + clamp(1rem, 3vw, 1.5rem));
			padding-block-end: clamp(2rem, 5.5vw, 3rem);
			padding-inline: clamp(2rem, 8.7vw, 4.25rem);
		}

		.menu-list-heading {
			font-size: var(--text-nav);
			line-height: var(--leading-heading);
		}

		.menu-list:nth-child(2) {
			display: block;
		}

		.menu-social-list {
			flex-direction: row;
			flex-wrap: wrap;
			gap: 0.75rem 1.25rem;
		}

		.menu-social-list .menu-list-heading {
			width: 100%;
		}

		.menu-social-list .menu-list-item span {
			font-size: var(--text-nav);
		}

		.menu-list-item span {
			font-size: var(--text-menu);
			line-height: var(--leading-heading);
		}

		:global(.menu-close) {
			width: 6vw;
			height: 6vw;
		}

		:global(.menu-close) p {
			font-size: var(--text-label);
		}

		.inner-header {
			height: var(--nav-height);
		}

		.wordmark-title {
			font-size: var(--text-nav);
			line-height: var(--leading-heading);
		}

		.contact-cta {
			display: none;
		}

		:global(.language-switch) {
			font-size: var(--text-label);
		}

		.right-container {
			gap: calc(var(--layout-columns-gap) * 0.45);
		}

		:global(.lab-menu-cta) {
			min-height: 12vw;
			padding: 1.2vw 2.2vw;
			font-size: var(--text-menu);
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
			width: var(--nav-height);
			height: var(--nav-height);
			min-width: var(--nav-height);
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
