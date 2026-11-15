<script lang="ts">
	import backgroundTrack from '#lib/assets/forest-mist-whispers.mp3';
	import { gsap } from 'gsap';
	import { onDestroy, tick } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';

	let isPlaying = $state(false);
	let hasError = $state(false);
	let audioElement = $state<HTMLAudioElement>();
	let wavePath = $state<SVGPathElement>();
	let waveTimeline: gsap.core.Timeline | undefined;
	let volumeTween: gsap.core.Tween | undefined;
	let toggleSequence = 0;

	function updateWaveMotion(active: boolean): void {
		waveTimeline?.kill();
		const path = wavePath;
		if (!path || typeof window === 'undefined') return;

		if (!active) {
			gsap.set(path, { clearProps: 'transform' });
			return;
		}

		const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		waveTimeline = gsap.timeline({ repeat: -1, yoyo: true }).to(path, {
			scaleY: prefersReducedMotion ? 1.16 : 1.35,
			scaleX: prefersReducedMotion ? 1.02 : 1.04,
			duration: prefersReducedMotion ? 0.65 : 0.42,
			ease: 'sine.inOut',
			transformOrigin: '50% 50%',
			svgOrigin: '12 12'
		});
	}

	async function toggleMusic(): Promise<void> {
		const request = ++toggleSequence;
		hasError = false;

		if (isPlaying) {
			isPlaying = false;
			await tick();
			updateWaveMotion(false);
			volumeTween?.kill();
			if (audioElement) {
				volumeTween = gsap.to(audioElement, {
					volume: 0,
					duration: 0.7,
					ease: 'sine.out',
					onComplete: () => {
						audioElement?.pause();
						if (audioElement) audioElement.currentTime = 0;
					}
				});
			}
			return;
		}

		isPlaying = true;
		await tick();
		updateWaveMotion(true);

		try {
			if (!audioElement) {
				throw new Error('Ambient music audio element is unavailable.');
			}
			volumeTween?.kill();
			audioElement.volume = 0;
			await audioElement.play();
			if (request !== toggleSequence) {
				if (!isPlaying) audioElement.pause();
				return;
			}
			volumeTween = gsap.to(audioElement, {
				volume: 0.2,
				duration: 1.4,
				ease: 'sine.out'
			});
		} catch (error) {
			if (request !== toggleSequence) return;
			console.error('Unable to start site ambient music.', error);
			audioElement?.pause();
			isPlaying = false;
			await tick();
			updateWaveMotion(false);
			hasError = true;
		}
	}

	onDestroy(() => {
		toggleSequence++;
		waveTimeline?.kill();
		volumeTween?.kill();
		audioElement?.pause();
	});
</script>

<audio bind:this={audioElement} src={backgroundTrack} loop preload="none" aria-hidden="true"></audio>

<button
	class="site-music-toggle"
	type="button"
	aria-label={isPlaying ? m.nav_music_turn_off() : m.nav_music_turn_on()}
	aria-pressed={isPlaying}
	title={isPlaying ? m.nav_music_turn_off() : m.nav_music_turn_on()}
	onclick={toggleMusic}
>
	<svg viewBox="0 0 24 24" aria-hidden="true">
		{#if isPlaying}
			<path
				bind:this={wavePath}
				d="M4 12c2.2 0 2.3-5.5 5-5.5s2.8 11 5.5 11 2.8-5.5 5.5-5.5"
			/>
		{:else}
			<path d="M6 12h12" />
		{/if}
	</svg>
</button>
{#if hasError}
	<span class="music-error" role="status">{m.nav_music_unavailable()}</span>
{/if}

<style>
	.site-music-toggle {
		display: grid;
		width: var(--portfolio-nav-height);
		height: var(--portfolio-nav-height);
		flex: 0 0 auto;
		place-items: center;
		border: 0;
		border-radius: 50%;
		background: var(--secondary);
		color: var(--portfolio-ink);
		cursor: pointer;
		transition: background-color var(--motion-standard) var(--motion-ease-standard);
	}

	.site-music-toggle:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 3px;
	}

	.site-music-toggle svg {
		width: 64%;
		height: 64%;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 3.6;
	}

	.music-error {
		position: absolute;
		inset-block-start: calc(100% + 0.5rem);
		inset-inline-end: 0;
		z-index: 1;
		width: max-content;
		max-width: min(18rem, 80vw);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-md);
		background: var(--foreground);
		color: var(--background);
		font-size: var(--portfolio-type-label);
		line-height: var(--portfolio-leading-copy);
	}
</style>
