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
const totalAwards = awards.items.reduce((sum, item) => sum + item.count, 0);
const awardsWatermark = $derived([m.awards_heading(), mulverse.name]);
const articlesWatermark = $derived([m.articles_heading()]);
const talksWatermark = $derived([mulverse.name, m.company_category()]);
</script>

<section
	class="awards-section"
	id="awards"
	aria-labelledby="awards-heading"
>
	<div class="recognition-block recognition-block--awards">
		<InteractiveWatermark words={awardsWatermark} />
		<header class="recognition-header layout-grid-inner">
			<h2 id="awards-heading">{m.awards_heading()}</h2>
			<div class="recognition-stat">
				<svg class="recognition-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
					<path d="M12 2c1.1 0 1.8 1.5 1.8 4.2 0 1.5-.3 2.8-.7 3.7.8-.7 2-1.6 3.3-2.3 2.3-1.3 4-1.3 4.5-.3.6 1-.3 2.4-2.6 3.7-1.3.7-2.6 1.2-3.6 1.3 1 .2 2.3.6 3.6 1.4 2.3 1.3 3.2 2.7 2.6 3.7-.5 1-2.2 1-4.5-.3-1.3-.8-2.5-1.6-3.3-2.3.4.9.7 2.2.7 3.7 0 2.7-.7 4.2-1.8 4.2s-1.8-1.5-1.8-4.2c0-1.5.3-2.8.7-3.7-.8.7-2 1.5-3.3 2.3-2.3 1.3-4 1.3-4.5.3-.6-1 .3-2.4 2.6-3.7 1.3-.8 2.6-1.2 3.6-1.4-1-.1-2.3-.6-3.6-1.3-2.3-1.3-3.2-2.7-2.6-3.7.5-1 2.2-1 4.5.3 1.3.7 2.5 1.6 3.3 2.3-.4-.9-.7-2.2-.7-3.7C10.2 3.5 10.9 2 12 2Z" />
				</svg>
				<span class="recognition-count">{totalAwards}</span>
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
	</div>

	<div class="recognition-block" id="articles" aria-labelledby="articles-heading">
		<InteractiveWatermark words={articlesWatermark} />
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
					<a
						class="recognition-link article-title"
						href={article.href ?? 'https://labs.mulverse.com/'}
						target="_blank"
						rel="noopener noreferrer"
					>
						<svg class="recognition-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
							<path d="M4 12 12 4m0 0H5.5M12 4v6.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
						</svg>
						<span>{article.publication} — {article.title}</span>
					</a>
				</li>
			{/each}
		</ul>
	</div>

	<div class="recognition-block" id="talks" aria-labelledby="talks-heading">
		<InteractiveWatermark words={talksWatermark} />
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
				<li>
					<a
						class="talk-row recognition-link layout-grid-inner"
						href={talk.href ?? 'https://labs.mulverse.com/'}
						target="_blank"
						rel="noopener noreferrer"
					>
						<span class="talk-event">
							<svg class="recognition-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
								<path d="M4 12 12 4m0 0H5.5M12 4v6.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
							</svg>
							<span>{talk.event}</span>
						</span>
						<span class="talk-meta">{talk.date} {talk.location}</span>
					</a>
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
		padding-block: calc(var(--nav-height) + clamp(3rem, 6vw, 6rem)) clamp(5rem, 9vw, 9rem);
		background: var(--effect-fluid-background);
		color: var(--foreground-inverse);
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
		position: relative;
		isolation: isolate;
		margin-top: clamp(4.5rem, 9vw, 8.5rem);
		padding-top: clamp(2.5rem, 5vw, 4.5rem);
		border-top: 1px solid color-mix(in srgb, var(--foreground-inverse) 17%, transparent);
	}

	.recognition-block--awards {
		margin-top: 0;
		padding-top: 0;
		border-top: 0;
	}

	#talks :global(.watermark-row:last-child .watermark-text) {
		color: transparent;
		-webkit-text-stroke: 1.5px color-mix(in srgb, var(--foreground-inverse) 14%, transparent);
	}

	.recognition-header {
		align-items: center;
		margin-bottom: clamp(2rem, 4vw, 3.5rem);
	}

	.recognition-header h2,
	.recognition-header h3 {
		grid-column: 1 / 8;
		margin: 0;
		font-size: clamp(2.5rem, 4.8vw, 5.25rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: -0.05em;
		line-height: 0.92;
		text-transform: uppercase;
	}

	:global(html[dir='rtl']) .recognition-header h2,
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
		display: inline-flex;
		align-items: center;
		width: fit-content;
		color: inherit;
		text-decoration: none;
	}

	.talk-row {
		color: color-mix(in srgb, var(--foreground-inverse) 44%, transparent);
		text-decoration: none;
	}

	.talk-event {
		grid-column: 8 / 13;
		display: inline-flex;
		align-items: center;
		text-decoration: line-through;
		text-decoration-thickness: 1px;
	}

	.talk-meta {
		grid-column: 13 / -1;
		color: color-mix(in srgb, var(--foreground-inverse) 38%, transparent);
		text-decoration: line-through;
		text-decoration-thickness: 1px;
		transition: color var(--duration-normal) var(--ease-standard);
	}

	.recognition-arrow {
		width: 0;
		height: 0.95em;
		flex: 0 0 auto;
		overflow: hidden;
		opacity: 0;
		transform: translate(-0.2em, 0.2em) scaleX(var(--inline-direction));
		transition:
			width 0.28s cubic-bezier(0.22, 1, 0.36, 1),
			margin-inline-end 0.28s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.22s ease,
			transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.recognition-link:hover {
		color: var(--foreground-inverse);
	}

	.recognition-link:hover .recognition-arrow {
		width: 0.95em;
		margin-inline-end: 0.45em;
		opacity: 1;
		transform: translate(0, 0) scaleX(var(--inline-direction));
	}

	.recognition-link:hover .talk-meta {
		color: var(--foreground-inverse);
	}

	@media (max-width: 811px) {
		.awards-section {
			padding-block: 2rem 4rem;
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

		.recognition-header h2,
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
