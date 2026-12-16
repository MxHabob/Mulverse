<script lang="ts">
import { Link } from "@mulverse/ui";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  nextPage: {
    title: string;
    href: string;
  };
};

let { nextPage }: Props = $props();
</script>

<section class="next-page-section" aria-labelledby="next-page-title">
	<div class="next-page-prompt">
		<p>{m.footer_next_page()}</p>
	</div>
	<div class="next-page-main">
		<h2 id="next-page-title">{nextPage.title}</h2>
		<Link
			class="next-page-link"
			variant="secondary"
			href={nextPage.href}
			aria-label={m.nav_go_to({ label: nextPage.title })}
		>
			<span>{nextPage.title}</span>
			<span class="next-page-progress" aria-hidden="true">
				<span class="next-page-progress-fill"></span>
			</span>
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path d="M4 12h15m-6-6 6 6-6 6" />
			</svg>
		</Link>
	</div>
</section>

<style>
	.next-page-section {
		position: relative;
		display: flex;
		min-height: clamp(16rem, 34svh, 24rem);
		flex-direction: column;
		justify-content: space-between;
		overflow: hidden;
		padding-block: clamp(2.5rem, 6svh, 4.5rem) clamp(2rem, 5svh, 3.5rem);
		padding-inline: 0;
		background: var(--brand-background);
		border-top: 1px solid color-mix(in srgb, var(--brand-foreground) 12%, transparent);
		box-shadow: none;
		color: var(--brand-foreground);
	}

	.next-page-prompt {
		padding-inline: var(--layout-margin);
		font-size: var(--text-label);
		letter-spacing: var(--tracking-label);
		line-height: var(--leading-copy);
		text-transform: uppercase;
	}

	.next-page-prompt p {
		margin: 0;
	}

	.next-page-main {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--layout-column-gap);
		padding-inline: var(--layout-margin);
	}

	.next-page-main h2 {
		max-width: 70%;
		margin: 0;
		font-size: var(--text-heading);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-heading);
		line-height: var(--leading-heading);
		text-transform: uppercase;
	}

	:global(.next-page-link) {
		display: flex;
		min-width: min(38%, 21rem);
		align-items: center;
		gap: clamp(0.75rem, 1.2vw, 1.5rem);
		color: inherit;
		font-size: var(--text-label);
		font-weight: inherit;
		letter-spacing: var(--tracking-label);
		text-decoration: none;
		text-transform: uppercase;
	}

	:global(.next-page-link:hover) {
		color: inherit;
		text-decoration: none;
	}

	.next-page-progress {
		position: relative;
		display: block;
		height: 0.25rem;
		flex: 1;
		overflow: hidden;
		background: color-mix(in srgb, currentColor 20%, transparent);
	}

	.next-page-progress-fill {
		position: absolute;
		inset: 0;
		background: var(--brand-primary);
		transform: scaleX(0.18);
		transform-origin: left center;
		transition: transform var(--duration-slow) var(--ease-standard);
	}

	:global(.next-page-link:hover) .next-page-progress-fill,
	:global(.next-page-link:focus-visible) .next-page-progress-fill {
		transform: scaleX(1);
	}

	:global(.next-page-link svg) {
		width: 1.25rem;
		height: 1.25rem;
		flex: 0 0 auto;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.5;
		transform: scaleX(var(--inline-direction));
		transition: transform var(--duration-normal) var(--ease-standard);
	}

	:global(.next-page-link:hover svg) {
		transform: translateX(calc(var(--inline-direction) * 0.25rem))
			scaleX(var(--inline-direction));
	}

	:global([dir='rtl']) .next-page-progress-fill {
		transform-origin: right center;
	}

	@media (max-width: 811px) {
		.next-page-section {
			min-height: clamp(18rem, 42svh, 24rem);
			padding-block: 2rem 1.5rem;
		}

		.next-page-main {
			align-items: flex-start;
			flex-direction: column;
		}

		.next-page-main h2 {
			max-width: 100%;
			font-size: var(--text-display);
		}

		:global(.next-page-link) {
			width: 100%;
			min-width: 0;
			font-size: var(--text-label);
		}
	}
</style>
