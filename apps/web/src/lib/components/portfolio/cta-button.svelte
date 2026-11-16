<script lang="ts">
	import { Button } from '@mulverse/ui';

	type Props = {
		href: string;
		label: string;
		target?: boolean;
	};

	let { href, label, target = false }: Props = $props();
</script>

<Button
	class="btn-posnawr"
	variant="default"
	size="lg"
	{href}
	target={target ? '_blank' : undefined}
	rel={target ? 'noopener noreferrer' : undefined}
	aria-label={label}
	data-sveltekit-reset={false}
>
	<span class="label-classic">{label}</span>
	<svg class="arrow-classic" viewBox="0 0 26 27" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
		<path d="M23.2338 12.28L14.7538 20.8V0.239998H11.3538V20.76L2.87375 12.28L0.59375 14.56L13.0738 27L25.5138 14.56L23.2338 12.28Z" />
	</svg>
	<span class="ball" aria-hidden="true"></span>
</Button>

<style>
	:global(.btn-posnawr) {
		--accentColor: var(--card);
		--black: var(--foreground);
		--fillColor: var(--accent);
		--layout-columns-gap: var(--portfolio-layout-columns-gap);
		position: relative;
		display: flex;
		height: 2.5vw;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		gap: calc(var(--layout-columns-gap) / 2);
		padding: 0 1.25vw;
		border-radius: 9vw;
		color: var(--portfolio-button-foreground);
		background-color: var(--accentColor);
		box-shadow:
			0 0.32vw 0.52vw #0000000a,
			0 0.12vw 0.22vw #0000000a;
		text-decoration: none;
	}

	:global(.btn-posnawr:hover .ball) {
		z-index: 1;
		width: 25vw;
		height: 25vw;
	}

	:global(.btn-posnawr:hover .label-classic) {
		transform: translate3d(calc(var(--inline-direction) * var(--layout-columns-gap) * -0.4), 0, 0);
	}

	:global(.btn-posnawr:hover .arrow-classic) {
		transform: translate3d(calc(var(--inline-direction) * var(--layout-columns-gap) * -1.3), 0, 0)
			scaleX(var(--inline-direction)) rotate(-90deg);
		fill: var(--black);
		stroke: var(--black);
	}

	:global(.btn-posnawr .label-classic) {
		position: relative;
		z-index: 2;
		font-size: var(--portfolio-type-label);
		font-weight: var(--portfolio-weight-medium);
		line-height: 1;
		transition: all 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	:global(.btn-posnawr .arrow-classic) {
		position: absolute;
		inset-inline-end: calc(var(--layout-columns-gap) * -0.8);
		z-index: 2;
		width: 0.6vw;
		height: 0.6vw;
		fill: var(--black);
		stroke: var(--black);
		transform: scaleX(var(--inline-direction)) rotate(-90deg);
		transition: all 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	:global(.btn-posnawr .ball) {
		position: absolute;
		z-index: 1;
		display: block;
		width: 0;
		height: 0;
		border-radius: 40vw;
		background-color: var(--fillColor);
		transform: translate(-50%, -50%);
		transition:
			width 0.6s cubic-bezier(0.4, 0, 0.1, 1),
			height 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	@media (max-width: 811px) {
		:global(.btn-posnawr) {
			height: 9vw;
			padding: 0 4vw;
		}

		:global(.btn-posnawr:hover .ball) {
			width: 80vw;
			height: 80vw;
		}

		:global(.btn-posnawr:hover .label-classic) {
			transform: translate3d(calc(var(--inline-direction) * var(--layout-columns-gap) * -0.3), 0, 0);
		}

		:global(.btn-posnawr:hover .arrow-classic) {
			transform: translate3d(calc(var(--inline-direction) * var(--layout-columns-gap) * -1.2), 0, 0)
				scaleX(var(--inline-direction)) rotate(-90deg);
		}

		:global(.btn-posnawr .label-classic) {
			font-size: var(--portfolio-type-label);
			font-weight: var(--portfolio-weight-medium);
			line-height: 1;
		}

			:global(.btn-posnawr .arrow-classic) {
			width: 2vw;
			height: 2vw;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.btn-posnawr .ball) {
			display: none;
		}

		:global(.btn-posnawr:hover .label-classic),
		:global(.btn-posnawr:hover .arrow-classic) {
			transform: none;
		}
	}
</style>
