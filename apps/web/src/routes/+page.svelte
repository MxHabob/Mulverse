<script lang="ts">
import SeoHead from "#lib/components/seo-head.svelte";
import AboutSection from "#lib/components/portfolio/about-section.svelte";
import DealerCardsSection from "#lib/components/portfolio/dealer-cards-section.svelte";
import HomeSection from "#lib/components/portfolio/home-section.svelte";
import PortalSection from "#lib/components/portfolio/portal-section.svelte";
import ProjectsSection from "#lib/components/portfolio/projects-section.svelte";
import QuoteSection from "#lib/components/portfolio/quote-section.svelte";
import ScrollSvgPath from "#lib/components/portfolio/scroll-svg-path.svelte";
import { m } from "#lib/paraglide/messages.js";
</script>

<SeoHead
	title={m.site_title()}
	description={m.site_description()}
	path="/"
/>

<div id="top" class="web-home">
	<ScrollSvgPath />
	<HomeSection />
	<AboutSection />
	<QuoteSection />
	<DealerCardsSection />
	<ProjectsSection />
	<PortalSection />
</div>

<style>
	.web-home {
		position: relative;
		background: var(--canvas);
		color: var(--foreground);
	}
</style>