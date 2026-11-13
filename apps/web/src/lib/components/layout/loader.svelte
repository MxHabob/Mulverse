<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';

	type Props = {
		navigating: boolean;
		overlay?: HTMLDivElement | null;
		onProgressComplete: () => void;
	};

	let { navigating, overlay = $bindable<HTMLDivElement | null>(null), onProgressComplete }: Props = $props();
	let fullName: HTMLHeadingElement | undefined = $state();
	let shortName: HTMLDivElement | undefined = $state();
	let shortNameLine: HTMLSpanElement | undefined = $state();
	let counter: HTMLHeadingElement | undefined = $state();
	let timeline: gsap.core.Timeline | undefined;
	let visualProgress = $state(0);

	onMount(() => {
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			visualProgress = 100;
			onProgressComplete();
			return;
		}

		if (!fullName || !shortName || !shortNameLine || !counter) {
			throw new Error('Loader animation elements were not mounted.');
		}

		const progress = { value: 0 };
		timeline = gsap
			.timeline()
			.to(progress, {
				value: 100,
				duration: 5,
				ease: 'power2.inOut',
				onUpdate: () => {
					visualProgress = Math.round(progress.value);
				},
				onComplete: onProgressComplete
			})
			.to(fullName, { yPercent: -120, duration: 1, ease: 'power4.inOut' })
			.to(shortName, { autoAlpha: 1, duration: 0.01 }, '<')
			.to(shortNameLine, { yPercent: 0, duration: 1, ease: 'power4.inOut' }, '<')
			.to(counter, { yPercent: -120, duration: 1, ease: 'power4.inOut' }, '<');

		return () => timeline?.kill();
	});
</script>

<div bind:this={overlay} id="loader" class="loader-overlay" aria-live="polite">
	{#if navigating}
		<h2 class="name-full">Loading</h2>
	{:else}
		<h2 bind:this={fullName} class="name-full">
			<span class="name-line">Evangelos Giatsidis</span>
		</h2>
		<div bind:this={shortName} class="name-short" aria-hidden="true">
			<span bind:this={shortNameLine} class="name-line">Call me Giats</span>
		</div>
		<h1 bind:this={counter} class="loader-counter" aria-label={`${visualProgress} percent loaded`}>
			{visualProgress}%
		</h1>
	{/if}
</div>

<style>
	.loader-overlay {
		position: fixed;
		z-index: var(--portfolio-layer-loader);
		inset: 0;
		display: grid;
		place-items: center;
		overflow: hidden;
		background: var(--portfolio-white);
		color: #020002;
	}

	.name-full,
	.name-short {
		grid-area: 1 / 1;
		margin: 0;
		overflow: hidden;
		font-size: 4.7vw;
		font-weight: 550;
		letter-spacing: -0.07em;
		line-height: 1.2;
		text-align: center;
	}

	.name-full {
		display: inline-block;
	}

	.name-short {
		visibility: hidden;
	}

	.name-line {
		position: relative;
		display: block;
	}

	.name-short .name-line {
		transform: translateY(120%);
	}

	.loader-counter {
		position: absolute;
		right: 0;
		bottom: 2svh;
		margin: 0;
		overflow: hidden;
		font-size: 6.7vw;
		font-weight: 550;
		letter-spacing: -0.09em;
		line-height: 1.2;
		font-variant-numeric: tabular-nums;
	}

	@media (max-width: 811px) {
		.name-full,
		.name-short {
			font-size: 7.6vw;
		}

		.loader-counter {
			font-size: 9.4vw;
		}
	}
</style>
