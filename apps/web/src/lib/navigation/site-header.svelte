<script lang="ts">
	import { getLocale, localizeHref, type Locale } from '#lib/paraglide/runtime.js';
	import { ArrowUpRight, Button, Link, Menu } from '@mulverse/ui';
	import { siteConfig } from '../config/site.js';

	const locale = $derived(getLocale());
	const nextLocale: Locale = $derived(locale === 'ar' ? 'en' : 'ar');
	const localizedHome = $derived(localizeHref('/', { locale: nextLocale }));
</script>

<header class="site-header">
	<div class="site-header__inner">
		<a class="site-brand" href={localizeHref('/')} aria-label={siteConfig.name}>
			<span class="site-brand__mark" aria-hidden="true">M</span>
			<span>{siteConfig.name}</span>
		</a>

		<nav class="site-nav" aria-label={locale === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}>
			{#each siteConfig.navigation as item (item.href)}
				<Link href={item.href} variant="muted" class="site-nav__link">
					{item.label[locale]}
				</Link>
			{/each}
		</nav>

		<details class="mobile-nav">
			<summary aria-label={locale === 'ar' ? 'فتح قائمة التنقل' : 'Open navigation'}>
				<Menu size={19} aria-hidden="true" />
			</summary>
			<nav aria-label={locale === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}>
				{#each siteConfig.navigation as item (item.href)}
					<Link href={item.href} variant="secondary" class="mobile-nav__link">
						{item.label[locale]}
					</Link>
				{/each}
			</nav>
		</details>

		<div class="site-header__actions">
			<a class="site-locale" href={localizedHome} lang={nextLocale}>
				{nextLocale === 'ar' ? 'العربية' : 'English'}
			</a>
			<Button
				href="#contact"
				size="sm"
				class="site-header__cta"
				aria-label={locale === 'ar' ? 'ابدأ حواراً' : 'Start a conversation'}
			>
				<span class="site-header__cta-label">
					{locale === 'ar' ? 'ابدأ حواراً' : 'Start a conversation'}
				</span>
				<ArrowUpRight size={15} aria-hidden="true" />
			</Button>
		</div>
	</div>
</header>

<style>
	.site-header {
		position: relative;
		z-index: var(--layer-dropdown);
		border-bottom: 1px solid color-mix(in oklch, var(--border), transparent 25%);
	}

	.site-header__inner {
		display: flex;
		width: min(100% - 3rem, 80rem);
		min-height: 5.25rem;
		align-items: center;
		justify-content: space-between;
		gap: 2rem;
		margin-inline: auto;
	}

	.site-brand {
		display: inline-flex;
		align-items: center;
		gap: 0.7rem;
		color: var(--foreground);
		font-size: 1.05rem;
		font-weight: 650;
		letter-spacing: -0.035em;
		text-decoration: none;
	}

	.site-brand__mark {
		display: grid;
		width: 2rem;
		aspect-ratio: 1;
		place-items: center;
		border-radius: 0.7rem;
		background: var(--foreground);
		color: var(--background);
		font-size: 0.9rem;
		font-weight: 750;
	}

	.site-nav,
	.site-header__actions {
		display: flex;
		align-items: center;
	}

	.site-nav {
		gap: clamp(0.75rem, 2vw, 2rem);
	}

	:global(.site-nav__link),
	.site-locale {
		font-size: 0.82rem;
		text-decoration: none;
	}

	.mobile-nav {
		display: none;
	}

	.site-header__actions {
		gap: 1.1rem;
	}

	.site-locale {
		color: var(--muted-foreground);
		transition: color var(--motion-fast) var(--motion-ease-standard);
	}

	.site-locale:hover {
		color: var(--foreground);
	}

	@media (max-width: 46rem) {
		.site-header__inner {
			width: min(100% - 2rem, 80rem);
			min-height: 4.5rem;
		}

		.site-nav {
			display: none;
		}

		.mobile-nav {
			position: relative;
			display: block;
			margin-inline-start: auto;
		}

		.mobile-nav summary {
			display: grid;
			width: 2.5rem;
			height: 2.5rem;
			place-items: center;
			border: 1px solid var(--border);
			border-radius: 0.65rem;
			color: var(--foreground);
			cursor: pointer;
			list-style: none;
		}

		.mobile-nav summary::-webkit-details-marker {
			display: none;
		}

		.mobile-nav summary:focus-visible {
			outline: 2px solid var(--ring);
			outline-offset: 2px;
		}

		.mobile-nav nav {
			position: absolute;
			inset-block-start: calc(100% + 0.6rem);
			inset-inline-end: 0;
			display: flex;
			min-width: 13rem;
			flex-direction: column;
			gap: 0.25rem;
			padding: 0.5rem;
			border: 1px solid var(--border);
			border-radius: 0.85rem;
			background: var(--popover);
			box-shadow: var(--shadow-floating);
		}

		:global(.mobile-nav__link) {
			justify-content: flex-start;
			padding: 0.65rem 0.75rem;
			text-decoration: none;
		}

		.site-header__actions {
			gap: 0.75rem;
		}

		.site-header__cta-label {
			display: none;
		}
	}
</style>
