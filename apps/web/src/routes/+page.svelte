<script lang="ts">
	import { getLocale } from '#lib/paraglide/runtime.js';
	import SiteHeader from '#lib/navigation/site-header.svelte';
	import HomeHero from '#lib/sections/home-hero.svelte';
	import HomeOverview from '#lib/sections/home-overview.svelte';
	import { siteConfig } from '#lib/config/site.js';

	const locale = $derived(getLocale());
</script>

<svelte:head>
	<title>{siteConfig.name} — {locale === 'ar' ? 'نفتح عوالم جديدة' : 'Open new worlds'}</title>
	<meta
		name="description"
		content={locale === 'ar'
			? 'نحوّل الأفكار الطموحة إلى تجارب رقمية تجمع بين التقنية والإبداع.'
			: 'We turn ambitious ideas into thoughtful digital experiences, bringing technology and imagination together.'}
	/>
</svelte:head>

<SiteHeader />
<main>
	<HomeHero {locale} />
	<HomeOverview {locale} />
</main>
<footer id="contact" class="site-footer">
	<div class="site-footer__inner">
		<div>
			<p class="site-footer__eyebrow">{locale === 'ar' ? 'الخطوة التالية' : 'The next step'}</p>
			<h2>{locale === 'ar' ? 'لنبنِ شيئاً ذا معنى.' : 'Let’s build something meaningful.'}</h2>
		</div>
		<a class="site-footer__top" href="#top">
			{locale === 'ar' ? 'العودة للأعلى' : 'Back to top'}
			<span aria-hidden="true">↑</span>
		</a>
	</div>
	<p class="site-footer__copyright">© {new Date().getFullYear()} {siteConfig.name}</p>
</footer>

<style>
	.site-footer {
		padding: clamp(4rem, 8vw, 7rem) max(1.5rem, calc((100vw - 80rem) / 2));
		background: var(--foreground);
		color: var(--background);
	}

	.site-footer__inner {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 2rem;
	}

	.site-footer__eyebrow {
		margin: 0 0 1.25rem;
		color: color-mix(in oklch, var(--background), transparent 45%);
		font-size: 0.72rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
	}

	h2 {
		max-width: 44rem;
		margin: 0;
		font-size: clamp(2.4rem, 6vw, 5rem);
		font-weight: 550;
		letter-spacing: -0.07em;
		line-height: 1.04;
	}

	.site-footer__top {
		display: inline-flex;
		flex: 0 0 auto;
		align-items: center;
		gap: 0.75rem;
		color: color-mix(in oklch, var(--background), transparent 28%);
		font-size: 0.8rem;
		text-decoration: none;
	}

	.site-footer__top span {
		display: grid;
		width: 2.2rem;
		aspect-ratio: 1;
		place-items: center;
		border: 1px solid color-mix(in oklch, var(--background), transparent 70%);
		border-radius: 50%;
	}

	.site-footer__copyright {
		margin: 5rem 0 0;
		padding-top: 1.2rem;
		border-top: 1px solid color-mix(in oklch, var(--background), transparent 83%);
		color: color-mix(in oklch, var(--background), transparent 50%);
		font-size: 0.72rem;
	}

	@media (max-width: 46rem) {
		.site-footer__inner {
			align-items: flex-start;
			flex-direction: column;
		}

		.site-footer__copyright {
			margin-top: 3rem;
		}
	}
</style>
