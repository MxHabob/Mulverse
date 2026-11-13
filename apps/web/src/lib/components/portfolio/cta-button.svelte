<script lang="ts">
	import { fluidButton } from './motion.js';

	type Props = {
		href: string;
		label: string;
	};

	let { href, label }: Props = $props();
</script>

<a class="cta-button" {href} aria-label={label} use:fluidButton>
	<span class="button-label">{label}</span>
	<span class="button-arrow" aria-hidden="true">↗</span>
	<span class="button-fill" aria-hidden="true"></span>
</a>

<style>
	.cta-button {
		position: relative;
		display: inline-flex;
		height: 2.5vw;
		min-height: 2.25rem;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		gap: 1.5rem;
		border-radius: 9vw;
		background: #f9f9f9;
		padding: 0 1.25vw;
		box-shadow:
			0 0.32vw 0.52vw rgb(0 0 0 / 4%),
			0 0.12vw 0.22vw rgb(0 0 0 / 4%);
		font-size: clamp(0.65rem, 0.85vw, 0.9rem);
		font-weight: 600;
		text-transform: uppercase;
	}

	.button-label,
	.button-arrow {
		position: relative;
		z-index: 2;
		transition:
			transform 600ms cubic-bezier(0.4, 0, 0.1, 1),
			color 600ms cubic-bezier(0.4, 0, 0.1, 1);
	}

	.button-arrow {
		position: absolute;
		right: -1rem;
		transform: rotate(45deg);
	}

	.button-fill {
		position: absolute;
		z-index: 1;
		left: 50%;
		top: 50%;
		width: 0;
		height: 0;
		border-radius: 50%;
		background: #f2ffbd;
		transform: translate(-50%, -50%);
		pointer-events: none;
	}

	.cta-button:hover .button-label {
		transform: translateX(-0.4rem);
	}

	.cta-button:hover .button-arrow {
		transform: translateX(-1.1rem) rotate(0);
	}

	@media (max-width: 811px) {
		.cta-button {
			height: 9vw;
			padding: 0 4vw;
		}

		.cta-button:hover .button-fill {
			width: 80vw;
			height: 80vw;
		}
	}
</style>
