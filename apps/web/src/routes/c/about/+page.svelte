<script lang="ts">
import SeoHead from "#lib/components/seo-head.svelte";
import { mulverse } from "@mulverse/content/company";
import About3dCards from "#lib/components/portfolio/about-3d-cards.svelte";
import AboutScrollStory from "#lib/components/portfolio/about-scroll-story.svelte";
import AboutSvgPath from "#lib/components/portfolio/about-svg-path.svelte";
import AwardsSection from "#lib/components/portfolio/awards-section.svelte";
import BrandsSection from "#lib/components/portfolio/brands-section.svelte";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import { buildFounderPersonSchema } from "#lib/seo/schema.js";
</script>

<SeoHead
	title={m.about_page_title({ company: mulverse.name })}
	description={m.about_description()}
	path="/c/about"
	pageType="AboutPage"
	breadcrumbs={[
		{ name: getLocale() === "ar" ? "الرئيسية" : "Home", path: "/" },
		{ name: m.nav_about(), path: "/c/about" },
	]}
	extraSchemas={[buildFounderPersonSchema()]}
/>

<div id="top" class="about-page">
	<div id="about-brand-wash" class="about-brand-wash" aria-hidden="true"></div>
	<AboutSvgPath />
	<AboutScrollStory />
	<BrandsSection />
	<AwardsSection />
	<About3dCards />
</div>

<style>
	.about-page {
		position: relative;
		background: var(--effect-fluid-background);
		color: var(--foreground-inverse);
	}

	.about-brand-wash {
		position: fixed;
		inset: 0;
		z-index: 0;
		background: var(--brand-primary);
		opacity: 0;
		pointer-events: none;
		will-change: opacity;
	}

	.about-page :global(section) {
		position: relative;
		z-index: 2;
		background: transparent;
		box-shadow: none;
	}

	:global(#mainContainer:has(.about-page) .pre-footer) {
		position: relative;
		z-index: 2;
		background: transparent;
		color: var(--foreground-inverse);
	}
</style>
