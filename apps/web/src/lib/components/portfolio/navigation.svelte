<script lang="ts">
import { page } from "$app/state";
import { goto } from "$app/navigation";
import { onDestroy, onMount } from "svelte";
import { mulverse } from "@mulverse/content/company";
import { projects } from "@mulverse/content/projects";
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

let currentLocale = $state(getLocale());
const headerPillars: MenuLink[] = $derived([
  { title: currentLocale === "ar" ? "الأبحاث" : "Research", href: "/r" },
  { title: m.nav_products(), href: "/p" },
  { title: currentLocale === "ar" ? "الإعلام" : "Media", href: "/m" },
  { title: currentLocale === "ar" ? "الشركة" : "Company", href: "/c" },
]);
const sitemapLinks: MenuLink[] = $derived([
  { title: m.nav_home(), href: "/" },
  { title: currentLocale === "ar" ? "الأبحاث" : "Research", href: "/r" },
  { title: m.nav_products(), href: "/p" },
  {
    title: currentLocale === "ar" ? "المركز الإعلامي" : "Media Center",
    href: "/m",
  },
  { title: currentLocale === "ar" ? "الشركة" : "Company", href: "/c" },
  { title: m.nav_contact(), href: "/c/contact" },
]);

const socialLinks: MenuLink[] = mulverse.socialLinks
  .filter((link) => link.name !== "Website")
  .map((link) => ({ title: link.name, href: link.url }));
const communityLink = mulverse.socialLinks.find(
  (link) => link.name === "Discord",
);
const labUrl = "https://labs.mulverse.com/";
const targetLocale = $derived(currentLocale === "en" ? "ar" : "en");
const targetLanguageName = $derived(
  targetLocale === "ar"
    ? m.language_arabic_autonym()
    : m.language_english_autonym(),
);

let menu = $state<HTMLElement | null>(null);
const activeProduct = $derived(
  page.route.id === "/p/[slug]" && page.params.slug
    ? (projects.find((item) => item.id === page.params.slug) ?? null)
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

function updateLabHoverOrigin(event: PointerEvent): void {
  const button = event.currentTarget;
  if (!(button instanceof HTMLElement)) return;

  const bounds = button.getBoundingClientRect();
  button.style.setProperty("--hover-x", `${event.clientX - bounds.left}px`);
  button.style.setProperty("--hover-y", `${event.clientY - bounds.top}px`);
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
  if (
    link.href === "/p" ||
    link.href === "/m" ||
    link.href === "/c" ||
    link.href === "/r"
  ) {
    return (
      page.url.pathname === link.href ||
      page.url.pathname.startsWith(`${link.href}/`)
    );
  }
  return page.url.pathname === link.href;
}

let hasOpened = false;

$effect(() => {
  if (!menu || !header || !stage || !ready) return;

  if (!open && !hasOpened) {
    gsap.set(menu, { autoAlpha: 0, pointerEvents: "none" });
    return;
  }
  if (open) {
    hasOpened = true;
  }

  const mainEl = document.querySelector<HTMLElement>("main");
  const fluidCanvas = document.getElementById("fluidCanvas");
  const scrollbar = document.getElementById("scrollbar");
  const menuItems = menu.querySelectorAll<HTMLElement>(
    ".menu-list-header, .menu-list-item, .lab-menu-cta, .menu-appearance",
  );
  const isMobile = window.matchMedia("(max-width: 811px)").matches;
  const inlineDirection = document.documentElement.dir === "rtl" ? -1 : 1;

  timeline?.kill();
  gsap.killTweensOf([
    menu,
    menuItems,
    mainEl,
    stage,
    header,
    fluidCanvas,
    scrollbar,
  ]);

  if (prefersReducedMotion()) {
    gsap.set(menu, {
      autoAlpha: open ? 1 : 0,
      pointerEvents: open ? "auto" : "none",
    });
    gsap.set(menuItems, { x: 0, clearProps: "willChange" });
    gsap.set(header, {
      autoAlpha: open ? 0 : 1,
      pointerEvents: open ? "none" : "auto",
      clearProps: "transform,willChange",
    });
    if (mainEl) {
      gsap.set(mainEl, {
        x: open ? `${-inlineDirection * 40}vw` : 0,
        scale: open ? 0.92 : 1,
        pointerEvents: open ? "none" : "auto",
        clearProps: open ? "willChange" : "transform,willChange,pointerEvents",
      });
    }
    gsap.set(stage, { opacity: open ? (isMobile ? 0.08 : 0.35) : 1 });
    if (fluidCanvas) gsap.set(fluidCanvas, { opacity: open ? 0 : 1 });
    if (scrollbar) gsap.set(scrollbar, { opacity: open ? 0 : 1 });
    return;
  }

  if (open) {
    gsap.set(menu, { autoAlpha: 0, pointerEvents: "auto" });
    gsap.set(menuItems, {
      x: -inlineDirection * 24,
      opacity: 0,
      force3D: true,
    });
    if (mainEl) gsap.set(mainEl, { willChange: "transform", force3D: true });

    timeline = gsap
      .timeline({
        defaults: { duration: 0.42, ease: "power3.out" },
      })
      .to(menu, { autoAlpha: 1, duration: 0.24 }, 0)
      .to(fluidCanvas, { opacity: 0, duration: 0.2 }, 0)
      .to(
        menuItems,
        {
          x: 0,
          opacity: 1,
          stagger: 0.015,
          duration: 0.36,
          force3D: true,
          clearProps: "willChange",
        },
        0.02,
      )
      .to(
        mainEl,
        {
          scale: 0.92,
          x: `${-inlineDirection * 40}vw`,
          pointerEvents: "none",
          force3D: true,
        },
        0,
      )
      .to(stage, { opacity: isMobile ? 0.08 : 0.35, duration: 0.4 }, 0)
      .to(
        scrollbar,
        { opacity: 0, x: `${-inlineDirection * 40}vw`, duration: 0.35 },
        0,
      )
      .to(
        header,
        {
          autoAlpha: 0,
          x: `${-inlineDirection * 24}vw`,
          pointerEvents: "none",
          force3D: true,
          duration: 0.35,
        },
        0,
      );
  } else {
    timeline = gsap
      .timeline({
        defaults: { duration: 0.42, ease: "power3.out" },
        onComplete: () => {
          gsap.set(menu, { autoAlpha: 0, pointerEvents: "none" });
          if (mainEl) {
            gsap.set(mainEl, {
              clearProps: "transform,willChange,pointerEvents",
            });
          }
          gsap.set(header, { clearProps: "transform,willChange" });
          gsap.set(stage, { clearProps: "opacity" });
          if (scrollbar) gsap.set(scrollbar, { clearProps: "transform" });
        },
      })
      .to(
        menuItems,
        {
          x: -inlineDirection * 20,
          opacity: 0,
          stagger: 0.012,
          duration: 0.22,
          force3D: true,
        },
        0,
      )
      .to(menu, { autoAlpha: 0, pointerEvents: "none", duration: 0.28 }, 0.08)
      .to(
        mainEl,
        {
          scale: 1,
          x: 0,
          pointerEvents: "auto",
          force3D: true,
        },
        0,
      )
      .to(stage, { opacity: 1, duration: 0.36 }, 0)
      .to(fluidCanvas, { opacity: 1, duration: 0.32 }, 0.1)
      .to(scrollbar, { opacity: 1, x: 0, duration: 0.32 }, 0)
      .to(
        header,
        {
          autoAlpha: 1,
          x: 0,
          pointerEvents: "auto",
          force3D: true,
          duration: 0.38,
        },
        0.04,
      );
  }
});

onDestroy(() => timeline?.kill());
</script>

<nav bind:this={menu} class="menu" id="menu">
	<div class="menu-wrapper">
		<div class="menu-list">
			<div class="menu-list-header">
				<h2 class="menu-list-heading">{m.footer_sitemap()}</h2>
				<div class="menu-header-actions">
					<Button
						class="menu-theme-toggle"
						variant="outline"
						size="icon"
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
					</Button>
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
				onpointerenter={updateLabHoverOrigin}
			>
				<span class="lab-menu-cta-fill" aria-hidden="true"></span>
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

	</div>
</nav>

<header
	bind:this={header}
	class="app-header"
	class:has-dark-backdrop={page.route.id === '/c/about'}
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
		{:else}
			<nav class="header-pillars" aria-label="Primary">
				{#each headerPillars as pillar (pillar.href)}
					<Link
						class="header-pillar-link {isActiveLink(pillar) ? 'is-active' : ''}"
						variant="secondary"
						href={pillar.href}
						data-sveltekit-reset={false}
					>
						{pillar.title}
					</Link>
				{/each}
			</nav>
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
					href={`mailto:${mulverse.contact.businessEmail}`}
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
		top: 94%;
		inset-inline-start: 0;
		z-index: -1;
		width: 100%;
		height: 2px;
		background: var(--white);
		content: '';
		transform: scale3d(0.001, 1, 1);
		transform-origin: var(--inline-start) 50%;
		opacity: 0;
		transition:
			transform 0.35s cubic-bezier(0.2, 1, 0.3, 1),
			opacity 0.2s ease;
	}

	.menu-list-item:hover::after {
		transform: scale3d(1, 1, 1);
		transform-origin: var(--inline-start) 50%;
		opacity: 0.45;
	}

	.menu-list-item.menu-list-item-active::after,
	.menu-list-item.menu-list-item-active:hover::after {
		transform: scale3d(1, 1, 1);
		transform-origin: var(--inline-start) 50%;
		opacity: 1;
	}

	.menu-list-item :global(.menu-nav-link),
	.menu-list-item > span {
		color: var(--white);
		text-decoration: none;
		transition: opacity 0.25s ease;
	}

	.menu-list-item :global(.menu-nav-link) {
		display: block;
		font-size: inherit;
		font-weight: inherit;
	}

	.menu-list-item :global(.menu-nav-link:hover) {
		color: var(--white);
		text-decoration: none;
		opacity: 0.78;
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
		width: clamp(2.25rem, 2.5vw, 2.75rem);
		height: clamp(2.25rem, 2.5vw, 2.75rem);
		flex: 0 0 auto;
		padding: 0;
		border: 0;
		border-radius: var(--radius-control);
		background: color-mix(in srgb, var(--white) 12%, transparent);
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

	.header-pillars {
		display: flex;
		align-items: center;
		gap: clamp(1rem, 2vw, 2rem);
		pointer-events: auto;
	}

	:global(.header-pillar-link) {
		font-size: var(--text-nav);
		font-weight: var(--font-weight-medium);
		opacity: 0.72;
		transition: opacity 0.2s ease;
		text-decoration: none;
	}

	:global(.header-pillar-link:hover),
	:global(.header-pillar-link.is-active) {
		opacity: 1;
		text-decoration: none;
	}

	@media (max-width: 900px) {
		.header-pillars {
			display: none;
		}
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
		border: 0;
		background: color-mix(in srgb, var(--foreground-inverse) 10%, transparent);
		color: var(--foreground-inverse);
		transition:
			color 0.3s ease,
			background-color 0.3s ease;
	}

	.app-header.has-dark-backdrop :global(.header-control:hover) {
		background: color-mix(in srgb, var(--foreground-inverse) 18%, transparent);
		color: var(--foreground-inverse);
	}

	.app-header.has-dark-backdrop .contact-cta :global(.btn-posnawr) {
		--black: var(--effect-fluid-background);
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
		border-radius: var(--radius-control);
		background: var(--canvas);
		color: var(--foreground);
		border: 0;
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
		--fillColor: color-mix(in srgb, var(--header-brand-accent) 70%, #000000);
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
		border-radius: var(--radius-control);
		padding-inline: clamp(1.25rem, 1.6vw, 1.75rem);
		box-shadow: none;
	}

	.contact-cta :global(.label-classic) {
		font-size: clamp(0.75rem, 0.9vw, 0.95rem);
	}

	:global(.header-control) {
		height: var(--nav-height);
		min-height: var(--nav-height);
		border: 0;
		border-radius: var(--radius-control);
	}

	:global(.language-switch) {
		min-width: var(--nav-height);
		padding-inline: clamp(0.8rem, 1.1vw, 1.1rem);
		font-size: var(--text-label);
		letter-spacing: var(--tracking-label);
		font-weight: var(--font-weight-medium);
	}

	.menu-header-actions {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		flex: 0 0 auto;
	}

	:global(.menu-theme-toggle) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: clamp(2.25rem, 2.5vw, 2.75rem);
		height: clamp(2.25rem, 2.5vw, 2.75rem);
		flex: 0 0 auto;
		padding: 0;
		border: 0;
		border-radius: var(--radius-control);
		background: color-mix(in srgb, var(--white) 10%, transparent);
		color: var(--white);
		transition:
			background-color var(--duration-normal) var(--ease-standard),
			transform var(--duration-fast) var(--ease-standard);
	}

	:global(.menu-theme-toggle:hover) {
		background: color-mix(in srgb, var(--white) 18%, transparent);
		color: var(--white);
	}

	:global(.menu-theme-toggle .appearance-icon) {
		width: 1rem;
		height: 1rem;
		flex: 0 0 auto;
		fill: none;
		color: currentColor;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.6;
	}

	:global(.lab-menu-cta) {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		box-sizing: border-box;
		width: 100%;
		min-height: 4.4vw;
		gap: var(--layout-columns-gap);
		margin-block-start: calc(var(--layout-columns-gap) * 1.5);
		padding: 0.75vw 1.1vw;
		overflow: hidden;
		isolation: isolate;
		border: 0;
		border-radius: var(--radius-control);
		background: color-mix(in srgb, var(--fillColor) 10%, transparent);
		color: var(--white);
		font-size: var(--text-menu);
		font-weight: var(--font-weight-semibold);
		text-decoration: none;
		transition: color 0.3s ease;
	}

	:global(.lab-menu-cta-fill) {
		position: absolute;
		top: var(--hover-y, 50%);
		left: var(--hover-x, 50%);
		z-index: 0;
		width: 260%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: var(--fillColor);
		pointer-events: none;
		transform: translate(-50%, -50%) scale(0);
		transition: transform 0.75s cubic-bezier(0.16, 1, 0.3, 1);
	}

	:global(.lab-menu-cta-label) {
		position: relative;
		z-index: 1;
	}

	:global(.lab-menu-cta:hover),
	:global(.lab-menu-cta:focus-visible) {
		color: var(--primary-foreground);
		text-decoration: none;
	}

	:global(.lab-menu-cta:hover .lab-menu-cta-fill),
	:global(.lab-menu-cta:focus-visible .lab-menu-cta-fill) {
		transform: translate(-50%, -50%) scale(1);
	}

	:global(.lab-menu-cta:focus-visible) {
		outline: 2px solid var(--fillColor);
		outline-offset: 3px;
	}

	:global(.lab-menu-cta-icon) {
		position: relative;
		z-index: 1;
		display: grid;
		width: 2.5vw;
		height: 2.5vw;
		flex: 0 0 auto;
		place-items: center;
		border-radius: 50%;
		background: var(--fillColor);
		color: var(--primary-foreground);
		transition:
			background-color 0.3s ease,
			color 0.3s ease;
	}

	:global(.lab-menu-cta:hover .lab-menu-cta-icon),
	:global(.lab-menu-cta:focus-visible .lab-menu-cta-icon) {
		background: color-mix(in srgb, var(--primary-foreground) 18%, transparent);
		color: var(--primary-foreground);
	}

	:global(.lab-menu-cta-icon svg) {
		width: 1.05vw;
		height: 1.05vw;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.8;
		transform: scaleX(var(--inline-direction));
		transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
	}

	:global(.lab-menu-cta:hover svg) {
		transform: translate(calc(var(--inline-direction) * 0.1em), -0.1em)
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

		:global(.menu-close),
		:global(.menu-theme-toggle) {
			width: 2.5rem;
			height: 2.5rem;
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
