<script lang="ts">
import { awards } from "@mulverse/content/company";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";

const awardCountFormat = new Intl.NumberFormat(getLocale(), {
  minimumIntegerDigits: 3,
});
</script>

<section
	class="awards-section"
	id="awards"
	aria-labelledby="awards-heading"
	aria-describedby={awards.isSample ? 'awards-demo-notice' : undefined}
>
	<span class="awards-watermark" aria-hidden="true">{m.awards_heading()}</span>

	<header class="awards-intro layout-grid-inner">
		<h2 id="awards-heading">{m.awards_heading()}</h2>
		<div class="awards-copy">
			<p>{m.awards_description()}</p>
			{#if awards.isSample}
				<p class="awards-demo-notice" id="awards-demo-notice">
					{m.awards_demo_notice()}
				</p>
			{/if}
		</div>
	</header>

	<ol class="award-list">
		{#each awards.items as award (award.id)}
			<li class="award-row layout-grid-inner">
				<span class="award-organization">{award.organization}</span>
				<span class="award-count">{awardCountFormat.format(award.count)}</span>
				<span class="award-recognition">{award.recognition}</span>
			</li>
		{/each}
	</ol>
</section>

<style>
	.awards-section {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		padding-block: clamp(5rem, 9vw, 9rem);
		background: var(--effect-fluid-background);
		color: var(--foreground-inverse);
	}

	.awards-watermark {
		position: absolute;
		z-index: -1;
		top: 12%;
		inset-inline-start: -0.035em;
		color: color-mix(in srgb, var(--foreground-inverse) 4%, transparent);
		font-size: clamp(10rem, 32vw, 38rem);
		font-weight: var(--font-weight-semibold);
		letter-spacing: -0.08em;
		line-height: 0.8;
		pointer-events: none;
		white-space: nowrap;
	}

	.awards-intro {
		align-items: end;
		margin-bottom: clamp(3rem, 6vw, 6rem);
	}

	.awards-intro h2 {
		grid-column: 1 / 9;
		margin: 0;
		font-size: clamp(3rem, 6.4vw, 7rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: -0.055em;
		line-height: 0.9;
		text-transform: uppercase;
	}

	.awards-copy {
		grid-column: 12 / -1;
		justify-self: end;
		max-width: 24rem;
	}

	.awards-copy p {
		margin: 0;
		font-size: var(--text-label);
		letter-spacing: var(--tracking-label);
		line-height: var(--leading-copy);
	}

	.awards-copy .awards-demo-notice {
		margin-top: 1rem;
		color: color-mix(in srgb, var(--foreground-inverse) 66%, transparent);
	}

	.award-list {
		padding: 0;
		margin: 0;
		list-style: none;
	}

	.award-row {
		align-items: center;
		padding-block: 1rem;
		border-top: 1px solid color-mix(in srgb, var(--foreground-inverse) 17%, transparent);
		font-size: var(--text-body);
		line-height: 1.35;
	}

	.award-row:last-child {
		border-bottom: 1px solid color-mix(in srgb, var(--foreground-inverse) 17%, transparent);
	}

	.award-organization {
		grid-column: 8 / 12;
	}

	.award-count {
		grid-column: 12 / 13;
		font-variant-numeric: tabular-nums;
	}

	.award-recognition {
		grid-column: 13 / -1;
	}

	:global(html[dir='rtl']) .awards-watermark,
	:global(html[dir='rtl']) .awards-intro h2 {
		letter-spacing: 0;
	}

	@media (max-width: 811px) {
		.awards-section {
			padding-block: 2rem 4rem;
		}

		.awards-watermark {
			top: 15%;
			font-size: 32vw;
		}

		.awards-intro {
			grid-template-columns: 1fr;
			gap: 1.5rem;
			margin-bottom: 3rem;
		}

		.awards-intro h2,
		.awards-copy {
			grid-column: 1;
		}

		.awards-intro h2 {
			font-size: clamp(2.75rem, 10vw, 5rem);
		}

		.awards-copy {
			justify-self: start;
		}

		.award-row {
			grid-template-columns: minmax(0, 1fr) 2.5rem minmax(0, 1.5fr);
			gap: 0.75rem;
			font-size: var(--text-label);
		}

		.award-organization,
		.award-count,
		.award-recognition {
			grid-column: auto;
		}
	}
</style>
