<script lang="ts">
import { partnerBrands } from "@mulverse/content/company";
import { m } from "#lib/paraglide/messages.js";

const rows = [
  { id: "first", brands: partnerBrands, reverse: false },
  { id: "second", brands: [...partnerBrands].reverse(), reverse: true },
] as const;
</script>

<section class="brands-section" id="brands" aria-labelledby="brands-heading">
	<div class="brands-intro layout-grid-inner">
		<h2 id="brands-heading">{m.brands_heading()}</h2>
		<p>{m.brands_description()}</p>
	</div>

	{#if partnerBrands.length > 0}
		<div class="brand-marquees" aria-hidden="true" dir="ltr">
			{#each rows as row (row.id)}
				<div class="brand-row">
					<div class="brand-track" class:reverse={row.reverse}>
						<div class="brand-set">
							{#each row.brands as brand (brand.id)}
								<div class="brand-logo">
									<img src={brand.src} alt="" loading="lazy" decoding="async" />
								</div>
							{/each}
						</div>
						<div class="brand-set" aria-hidden="true">
							{#each row.brands as brand (`${row.id}-${brand.id}`)}
								<div class="brand-logo">
									<img src={brand.src} alt="" loading="lazy" decoding="async" />
								</div>
							{/each}
						</div>
					</div>
				</div>
			{/each}
		</div>

		<ul class="visually-hidden" aria-label={m.brands_heading()}>
			{#each partnerBrands as brand (brand.id)}
				<li>{brand.name}</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.brands-section {
		position: relative;
		isolation: isolate;
		display: flex;
		flex-direction: column;
		justify-content: flex-start;
		overflow: hidden;
		padding-block: clamp(3rem, 5vw, 5rem);
		background: var(--effect-fluid-background);
		box-shadow: none;
		color: var(--foreground-inverse);
	}

	.brands-intro {
		display: grid;
		grid-template-columns: repeat(var(--layout-columns-count), minmax(0, 1fr));
		align-items: start;
		gap: var(--layout-column-gap);
	}

	.brands-intro h2 {
		grid-column: 1 / 12;
		margin: 0;
		font-size: clamp(3rem, 5vw, 5rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: -0.055em;
		line-height: 0.9;
		text-transform: uppercase;
	}

	.brands-intro p {
		grid-column: 13 / -1;
		justify-self: end;
		max-width: 16rem;
		margin: 0;
		font-size: clamp(0.75rem, 0.85vw, 1rem);
		letter-spacing: 0.02em;
		line-height: 1.35;
		text-transform: uppercase;
	}

	:global(html[dir='rtl']) .brands-intro h2,
	:global(html[dir='rtl']) .brands-intro p {
		letter-spacing: 0;
	}

	.brand-marquees {
		display: grid;
		gap: clamp(8rem, 11vw, 12rem);
		margin-top: clamp(6rem, 8vw, 8rem);
	}

	.brand-row {
		overflow: hidden;
		mask-image: linear-gradient(to right, transparent, #000 8%, #000 92%, transparent);
	}

	.brand-track {
		display: flex;
		width: max-content;
		animation: brand-marquee 48s linear infinite;
	}

	.brand-track.reverse {
		animation-duration: 56s;
		animation-direction: reverse;
	}

	.brand-row:hover .brand-track {
		animation-play-state: paused;
	}

	.brand-set {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		gap: clamp(3rem, 6vw, 7rem);
		padding-inline: clamp(2rem, 4vw, 4rem);
	}

	.brand-logo {
		position: relative;
		width: clamp(7rem, 9.5vw, 11rem);
		height: clamp(3.25rem, 3.5vw, 4rem);
		flex: 0 0 auto;
		overflow: hidden;
	}

	.brand-logo img {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		min-width: 0;
		min-height: 0;
		object-fit: cover;
		object-position: center;
		filter: grayscale(1);
		opacity: 0.78;
		transition: opacity 250ms ease;
	}

	.brand-logo img:hover {
		opacity: 1;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	@keyframes brand-marquee {
		from {
			transform: translateX(0);
		}

		to {
			transform: translateX(-50%);
		}
	}

	@media (max-width: 811px) {
		.brands-section {
			padding-block: 4rem 2rem;
		}

		.brands-intro {
			grid-template-columns: 1fr;
			gap: 1.5rem;
		}

		.brands-intro h2 {
			grid-column: 1;
			font-size: clamp(2.75rem, 10vw, 5rem);
		}

		.brands-intro p {
			grid-column: 1;
			justify-self: start;
		}

		.brand-marquees {
			gap: 3rem;
			margin-top: 5rem;
		}

		.brand-set {
			gap: 2.5rem;
		}

		.brand-logo {
			width: 8rem;
			height: 3rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(html:not([data-motion='always'])) .brand-row {
			overflow-x: auto;
			scrollbar-width: none;
		}

		:global(html:not([data-motion='always'])) .brand-row::-webkit-scrollbar {
			display: none;
		}

		:global(html:not([data-motion='always'])) .brand-track {
			animation: none;
		}

		:global(html:not([data-motion='always'])) .brand-set[aria-hidden='true'] {
			display: none;
		}
	}
</style>
