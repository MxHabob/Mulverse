<script lang="ts">
import backgroundTrack from "#lib/assets/celestial-ambient.wav";
import { onDestroy, tick } from "svelte";
import { gsap } from "#lib/motion/gsap.js";
import { shouldRunMotion } from "#lib/motion/policy.js";
import { Button, getInteractionContext } from "@mulverse/ui";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
};

let { enabled, onToggle }: Props = $props();
const interactions = getInteractionContext();
let isPlaying = $state(false);
let hasError = $state(false);
let audioElement = $state<HTMLAudioElement>();
let wavePath = $state<SVGPathElement>();
let waveTimeline: gsap.core.Timeline | undefined;
let volumeTween: gsap.core.Tween | undefined;
let toggleSequence = 0;

function updateHoverOrigin(event: PointerEvent): void {
  const button = event.currentTarget;
  if (!(button instanceof HTMLElement)) return;

  const bounds = button.getBoundingClientRect();
  button.style.setProperty("--hover-x", `${event.clientX - bounds.left}px`);
  button.style.setProperty("--hover-y", `${event.clientY - bounds.top}px`);
}

function updateWaveMotion(active: boolean): void {
  waveTimeline?.kill();
  const path = wavePath;
  if (!path || typeof window === "undefined") return;

  if (!active) {
    gsap.set(path, { clearProps: "transform" });
    return;
  }

  if (!shouldRunMotion()) {
    gsap.set(path, { clearProps: "transform" });
    return;
  }

  waveTimeline = gsap.timeline({ repeat: -1, yoyo: true }).to(path, {
    scaleY: 1.35,
    scaleX: 1.04,
    duration: 0.42,
    ease: "sine.inOut",
    transformOrigin: "50% 50%",
    svgOrigin: "12 12",
  });
}

async function toggleAudio(): Promise<void> {
  const request = ++toggleSequence;
  hasError = false;

  if (enabled) {
    onToggle(false);
    isPlaying = false;
    await tick();
    updateWaveMotion(false);
    volumeTween?.kill();
    if (audioElement) {
      volumeTween = gsap.to(audioElement, {
        volume: 0,
        duration: 0.7,
        ease: "sine.out",
        onComplete: () => {
          audioElement?.pause();
          if (audioElement) audioElement.currentTime = 0;
        },
      });
    }
    return;
  }

  interactions?.unlockSounds();
  onToggle(true);
  isPlaying = true;
  await tick();
  updateWaveMotion(true);

  try {
    if (!audioElement) {
      throw new Error("Ambient music audio element is unavailable.");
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
      ease: "sine.out",
    });
  } catch (error) {
    if (request !== toggleSequence) return;
    console.error("Unable to start site ambient music.", error);
    audioElement?.pause();
    onToggle(false);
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

<Button
	class="audio-toggle header-control"
	variant="outline"
	size="icon"
	aria-label={enabled ? m.nav_audio_turn_off() : m.nav_audio_turn_on()}
	aria-pressed={enabled}
	title={enabled ? m.nav_audio_turn_off() : m.nav_audio_turn_on()}
	onclick={toggleAudio}
	onpointerenter={updateHoverOrigin}
>
	<span class="audio-hover-fill" aria-hidden="true"></span>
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
</Button>
{#if hasError}
	<span class="music-error" role="status">{m.nav_audio_unavailable()}</span>
{/if}

<style>
	:global(.audio-toggle) {
		display: grid;
		position: relative;
		width: var(--nav-height);
		height: var(--nav-height);
		flex: 0 0 auto;
		place-items: center;
		padding: 0;
		overflow: hidden;
		isolation: isolate;
	}

	:global(.audio-toggle:hover) {
		border-color: var(--primary);
		background: var(--card);
	}

	:global(.audio-toggle:focus-visible) {
		border-color: var(--ring);
		outline: 2px solid var(--ring);
		outline-offset: 3px;
	}

	:global(.audio-hover-fill) {
		position: absolute;
		top: var(--hover-y, 50%);
		left: var(--hover-x, 50%);
		z-index: 0;
		width: 0;
		height: 0;
		border-radius: 50%;
		background: var(--accent);
		pointer-events: none;
		transform: translate(-50%, -50%);
		transition:
			width 0.75s cubic-bezier(0.16, 1, 0.3, 1),
			height 0.75s cubic-bezier(0.16, 1, 0.3, 1);
	}

	:global(.audio-toggle.audio-toggle:hover .audio-hover-fill),
	:global(.audio-toggle.audio-toggle:focus-visible .audio-hover-fill) {
		width: 300%;
		height: 300%;
	}

	:global(.audio-toggle svg) {
		position: relative;
		z-index: 1;
		width: 58%;
		height: 58%;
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
		font-size: var(--text-label);
		line-height: var(--leading-copy);
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.audio-hover-fill) {
			transition-duration: 0.2s;
		}
	}
</style>
