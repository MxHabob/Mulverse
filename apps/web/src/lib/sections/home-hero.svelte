<script lang="ts">
	import { ArrowDown, ArrowUpRight, Button } from '@mulverse/ui';

	let { locale }: { locale: 'en' | 'ar' } = $props();
</script>

<section id="top" class="hero" aria-labelledby="hero-title">
	<div class="hero__inner">
		<div class="hero__copy">
			<p class="hero__eyebrow">
				<span class="hero__status" aria-hidden="true"></span>
				{locale === 'ar' ? 'استوديو تقني مستقل' : 'Independent technology studio'}
			</p>
			<h1 id="hero-title">
				{#if locale === 'ar'}
					نبني منتجات<br />تفتح <span>عوالم جديدة.</span>
				{:else}
					We build products<br />that open <span>new worlds.</span>
				{/if}
			</h1>
			<p class="hero__description">
				{locale === 'ar'
					? 'نحوّل الأفكار الطموحة إلى تجارب رقمية متقنة، تجمع بين التقنية والإبداع.'
					: 'We turn ambitious ideas into thoughtful digital experiences, bringing technology and imagination together.'}
			</p>
			<div class="hero__actions">
				<Button href="#approach" size="lg">
					{locale === 'ar' ? 'اكتشف عالمنا' : 'Discover our world'}
					<ArrowUpRight size={16} aria-hidden="true" />
				</Button>
				<a class="hero__text-link" href="#capabilities">
					{locale === 'ar' ? 'ما الذي نصنعه؟' : 'What we create'}
					<ArrowDown size={15} aria-hidden="true" />
				</a>
			</div>
		</div>

		<div class="hero-art" aria-hidden="true">
			<div class="hero-art__orb hero-art__orb--outer"></div>
			<div class="hero-art__orb hero-art__orb--middle"></div>
			<div class="hero-art__orb hero-art__orb--inner"></div>
			<div class="hero-art__core"></div>
			<span class="hero-art__caption">Ideas in motion · 01</span>
		</div>

		<a class="hero__scroll" href="#approach" aria-label={locale === 'ar' ? 'انتقل للأسفل' : 'Scroll to explore'}>
			<span>01 / 03</span>
			<span class="hero__scroll-line"></span>
			<span>{locale === 'ar' ? 'استكشف' : 'Explore'}</span>
		</a>
	</div>
</section>

<style>
	.hero {
		position: relative;
		overflow: hidden;
	}

	.hero__inner {
		position: relative;
		display: grid;
		width: min(100% - 3rem, 80rem);
		min-height: min(48rem, calc(100svh - 5.25rem));
		align-items: center;
		grid-template-columns: minmax(0, 1fr) minmax(20rem, 0.9fr);
		margin-inline: auto;
		padding-block: 4rem 6rem;
	}

	.hero__copy {
		position: relative;
		z-index: 1;
		max-width: 42rem;
		padding-block: 3rem;
	}

	.hero__eyebrow {
		display: inline-flex;
		align-items: center;
		gap: 0.65rem;
		margin: 0 0 1.75rem;
		color: var(--muted-foreground);
		font-size: 0.78rem;
		font-weight: 550;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.hero__status {
		width: 0.45rem;
		aspect-ratio: 1;
		border-radius: 50%;
		background: var(--primary);
		box-shadow: 0 0 0 0.25rem color-mix(in oklch, var(--primary), transparent 84%);
	}

	h1 {
		margin: 0;
		font-size: clamp(3.2rem, 7.5vw, 6.7rem);
		font-weight: 570;
		letter-spacing: -0.075em;
		line-height: 0.99;
	}

	h1 span {
		color: color-mix(in oklch, var(--foreground), var(--primary) 43%);
	}

	.hero__description {
		max-width: 29rem;
		margin: 1.7rem 0 0;
		color: var(--muted-foreground);
		font-size: clamp(1rem, 1.4vw, 1.15rem);
		line-height: 1.75;
	}

	.hero__actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1.5rem;
		margin-top: 2.2rem;
	}

	.hero__text-link {
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		color: var(--foreground);
		font-size: 0.85rem;
		font-weight: 550;
		text-decoration: none;
	}

	.hero__text-link :global(svg) {
		color: var(--muted-foreground);
		transition: transform var(--motion-fast) var(--motion-ease-standard);
	}

	.hero__text-link:hover :global(svg) {
		transform: translateY(3px);
	}

	.hero-art {
		position: relative;
		display: grid;
		width: min(38vw, 31rem);
		aspect-ratio: 1;
		place-items: center;
		justify-self: end;
	}

	.hero-art::before,
	.hero-art::after {
		position: absolute;
		width: 140%;
		height: 1px;
		background: linear-gradient(90deg, transparent, var(--border), transparent);
		content: '';
		transform: rotate(-35deg);
	}

	.hero-art::after {
		transform: rotate(35deg);
	}

	.hero-art__orb {
		position: absolute;
		border: 1px solid color-mix(in oklch, var(--primary), transparent 65%);
		border-radius: 50%;
		transform: rotate(-28deg);
	}

	.hero-art__orb--outer {
		width: 100%;
		height: 45%;
	}

	.hero-art__orb--middle {
		width: 84%;
		height: 38%;
		transform: rotate(48deg);
	}

	.hero-art__orb--inner {
		width: 73%;
		height: 32%;
		transform: rotate(-67deg);
	}

	.hero-art__core {
		z-index: 1;
		width: 36%;
		aspect-ratio: 1;
		border: 1px solid color-mix(in oklch, var(--primary), transparent 45%);
		border-radius: 45% 55% 61% 39% / 46% 41% 59% 54%;
		background:
			radial-gradient(circle at 35% 30%, color-mix(in oklch, var(--primary), white 32%), transparent 14%),
			radial-gradient(circle at 65% 70%, color-mix(in oklch, var(--primary), transparent 35%), transparent 55%),
			linear-gradient(145deg, color-mix(in oklch, var(--primary), transparent 70%), var(--card));
		box-shadow:
			inset -1rem -1.5rem 2rem color-mix(in oklch, var(--primary), transparent 82%),
			0 0 5rem color-mix(in oklch, var(--primary), transparent 82%);
	}

	.hero-art__caption {
		position: absolute;
		right: 2%;
		bottom: 13%;
		color: var(--muted-foreground);
		font-size: 0.65rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.hero__scroll {
		position: absolute;
		right: 0;
		bottom: 2rem;
		display: flex;
		align-items: center;
		gap: 0.7rem;
		color: var(--muted-foreground);
		font-size: 0.65rem;
		letter-spacing: 0.08em;
		text-decoration: none;
		text-transform: uppercase;
	}

	.hero__scroll-line {
		width: 2.5rem;
		height: 1px;
		background: var(--border);
	}

	@media (max-width: 54rem) {
		.hero__inner {
			min-height: auto;
			grid-template-columns: minmax(0, 1fr);
			padding-block: 5rem 6rem;
		}

		.hero-art {
			position: absolute;
			right: -9rem;
			bottom: -1rem;
			width: min(65vw, 28rem);
			opacity: 0.45;
		}
	}

	@media (max-width: 46rem) {
		.hero__inner {
			width: min(100% - 2rem, 80rem);
			padding-block: 4.5rem 6rem;
		}

		h1 {
			font-size: clamp(3rem, 14vw, 5rem);
		}

		.hero__description {
			max-width: 25rem;
		}

		.hero-art {
			right: -12rem;
			bottom: -3rem;
			width: 85vw;
			opacity: 0.24;
		}

		.hero__scroll {
			bottom: 1.5rem;
		}
	}
</style>
