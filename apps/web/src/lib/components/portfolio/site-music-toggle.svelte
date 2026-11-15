<script lang="ts">
	import backgroundTrack from '#lib/assets/forest-mist-whispers.mp3';
	import { gsap } from 'gsap';
	import { onDestroy, tick } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';

	let isPlaying = $state(false);
	let hasError = $state(false);
	let audioElement = $state<HTMLAudioElement>();
	let toggleButton = $state<HTMLButtonElement>();
	let waveTimeline: gsap.core.Timeline | undefined;
	let volumeTween: gsap.core.Tween | undefined;
	let toggleSequence = 0;

	function updateWaveMotion(active: boolean): void {
		if (!toggleButton || typeof window === 'undefined') return;
		waveTimeline?.kill();

		if (!active || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		const bars = toggleButton.querySelectorAll<SVGRectElement>('.music-bar');
		const heights = [7, 12, 16, 11, 6];
		waveTimeline = gsap.timeline({ repeat: -1, yoyo: true });
		bars.forEach((bar, index) => {
			const height = heights[index];
			waveTimeline?.to(
				bar,
				{
					attr: { height, y: (24 - height) / 2 },
					duration: 0.32,
					ease: 'sine.inOut'
				},
				index * 0.07
			);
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
	bind:this={toggleButton}
	class="site-music-toggle"
	type="button"
	aria-label={isPlaying ? m.nav_music_turn_off() : m.nav_music_turn_on()}
	aria-pressed={isPlaying}
	title={isPlaying ? m.nav_music_turn_off() : m.nav_music_turn_on()}
	onclick={toggleMusic}
>
	<svg viewBox="0 0 24 24" aria-hidden="true">
		{#if isPlaying}
			<rect class="music-bar" x="4" y="10" width="2" height="4" rx="1" />
			<rect class="music-bar" x="8" y="9" width="2" height="6" rx="1" />
			<rect class="music-bar" x="12" y="8" width="2" height="8" rx="1" />
			<rect class="music-bar" x="16" y="9" width="2" height="6" rx="1" />
			<rect class="music-bar" x="20" y="10" width="2" height="4" rx="1" />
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

	.music-bar {
		fill: currentColor;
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
