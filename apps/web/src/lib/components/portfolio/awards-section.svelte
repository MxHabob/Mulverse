<script lang="ts">
import { articles, awards, mulverse, talks } from "@mulverse/content/company";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import InteractiveWatermark from "./interactive-watermark.svelte";

const awardCountFormat = new Intl.NumberFormat(getLocale(), {
  minimumIntegerDigits: 3,
});
const articleCountFormat = new Intl.NumberFormat(getLocale(), {
  minimumIntegerDigits: 2,
});
const watermarkWords = $derived([
  m.awards_heading(),
  m.articles_heading(),
  m.talks_heading(),
  mulverse.name,
  m.company_category(),
]);
</script>

<section
	class="awards-section"
	id="awards"
	aria-labelledby="awards-heading"
	aria-describedby={awards.isSample ? 'awards-demo-notice' : undefined}
>
	<InteractiveWatermark words={watermarkWords} />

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

	<div class="recognition-block" id="articles" aria-labelledby="articles-heading">
		<div class="recognition-header layout-grid-inner">
			<h3 id="articles-heading">{m.articles_heading()}</h3>
			<div class="recognition-stat">
				<svg class="recognition-icon" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
					<path d="M9 0.5C9.5 5.2 12.8 8.5 17.5 9C12.8 9.5 9.5 12.8 9 17.5C8.5 12.8 5.2 9.5 0.5 9C5.2 8.5 8.5 5.2 9 0.5Z" />
				</svg>
				<span class="recognition-count">{articleCountFormat.format(articles.items.length)}</span>
			</div>
		</div>
		<ul class="article-list">
			{#each articles.items as article (article.id)}
				<li class="article-row layout-grid-inner">
					<span class="article-title">
						{#if article.href}
							<a href={article.href} target="_blank" rel="noopener noreferrer">
								{article.publication} — {article.title}
							</a>
						{:else}
							{article.publication} — {article.title}
						{/if}
					</span>
				</li>
			{/each}
		</ul>
	</div>

	<div class="recognition-block" id="talks" aria-labelledby="talks-heading">
		<div class="recognition-header layout-grid-inner">
			<h3 id="talks-heading">{m.talks_heading()}</h3>
			<div class="recognition-stat">
				<svg class="recognition-icon" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
					<circle cx="9" cy="3" r="1.7" />
					<circle cx="4.5" cy="6" r="1.7" />
					<circle cx="13.5" cy="6" r="1.7" />
					<circle cx="9" cy="9" r="1.7" />
					<circle cx="4.5" cy="12" r="1.7" />
					<circle cx="13.5" cy="12" r="1.7" />
					<circle cx="9" cy="15" r="1.7" />
				</svg>
				<span class="recognition-count">{talks.items.length}</span>
			</div>
		</div>
		<ul class="talk-list">
			{#each talks.items as talk (talk.id)}
				<li class="talk-row layout-grid-inner">
					<span class="talk-event">{talk.event}</span>
					<span class="talk-meta">{talk.date} {talk.location}</span>
				</li>
			{/each}
		</ul>
	</div>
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

	.recognition-block {
		margin-top: clamp(4.5rem, 9vw, 8.5rem);
		padding-top: clamp(2.5rem, 5vw, 4.5rem);
		border-top: 1px solid color-mix(in srgb, var(--foreground-inverse) 17%, transparent);
	}

	.recognition-header {
		align-items: center;
		margin-bottom: clamp(2rem, 4vw, 3.5rem);
	}

	.recognition-header h3 {
		grid-column: 1 / 8;
		margin: 0;
		font-size: clamp(2.5rem, 4.8vw, 5.25rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: -0.05em;
		line-height: 0.92;
		text-transform: uppercase;
	}

	:global(html[dir='rtl']) .recognition-header h3 {
		letter-spacing: 0;
	}

	.recognition-stat {
		grid-column: 8 / 12;
		display: inline-flex;
		align-items: center;
		gap: 1.25rem;
		font-size: clamp(1.125rem, 1.4vw, 1.5rem);
		font-variant-numeric: tabular-nums;
	}

	.recognition-icon {
		width: 1.35rem;
		height: 1.35rem;
		flex-shrink: 0;
	}

	.article-list,
	.talk-list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.article-row,
	.talk-row {
		padding-block: 0.55rem;
		font-size: var(--text-body);
		line-height: 1.45;
		color: color-mix(in srgb, var(--foreground-inverse) 86%, transparent);
	}

	.article-title {
		grid-column: 8 / -1;
	}

	.article-title a {
		color: inherit;
		text-decoration: none;
		transition: opacity var(--duration-normal) var(--ease-standard);
	}

	.article-title a:hover {
		opacity: 0.7;
	}

	.talk-event {
		grid-column: 8 / 13;
	}

	.talk-meta {
		grid-column: 13 / -1;
		color: color-mix(in srgb, var(--foreground-inverse) 68%, transparent);
	}

	:global(html[dir='rtl']) .awards-intro h2 {
		letter-spacing: 0;
	}

	@media (max-width: 811px) {
		.awards-section {
			padding-block: 2rem 4rem;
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

		.recognition-header {
			grid-template-columns: 1fr auto;
			gap: 1rem;
		}

		.recognition-header h3 {
			grid-column: 1;
			font-size: clamp(2.25rem, 9vw, 4rem);
		}

		.recognition-stat {
			grid-column: 2;
		}

		.article-row {
			grid-template-columns: 1fr;
		}

		.article-title {
			grid-column: 1;
		}

		.talk-row {
			grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
			gap: 0.75rem;
		}

		.talk-event,
		.talk-meta {
			grid-column: auto;
		}
	}
</style>
