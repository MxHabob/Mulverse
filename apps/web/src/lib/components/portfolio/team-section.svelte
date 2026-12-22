<script lang="ts">
import { onMount } from "svelte";
import { fly } from "svelte/transition";
import { teamMembers } from "@mulverse/content/people";
import { prefersReducedMotion } from "@mulverse/ui";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import MagneticNavigationButton from "./magnetic-navigation-button.svelte";
import TeamParticlePortrait from "./team-particle-portrait.svelte";
import TextEncoder from "./text-encoder.svelte";

const teamPhotos = teamMembers.map((member) => member.photo);

let { isActive = true }: { isActive?: boolean } = $props();

const rotationDuration = 3000;
const progressTicks = Array.from({ length: 12 }, (_, index) => index);
const memberNumberFormat = new Intl.NumberFormat(getLocale(), {
  minimumIntegerDigits: 2,
});
const indexNumberFormat = new Intl.NumberFormat(getLocale(), {
  minimumIntegerDigits: 3,
});
let inlineDirection = $state<-1 | 1>(1);
let activeIndex = $state(0);
let pointerInside = $state(false);
let hasFocus = $state(false);
let slideDirection = $state<1 | -1>(1);
let hasMounted = $state(false);
let swipeOrigin: { x: number; y: number } | null = null;
let suppressNavigationClick = false;
let stage = $state<HTMLDivElement | null>(null);
let rotationRemaining = rotationDuration;
let rotationStartedAt = 0;
let rotationTimer: number | undefined;

const activeMember = $derived.by(() => {
  const member = teamMembers[activeIndex];
  if (!member) throw new Error(`Missing team member at index ${activeIndex}.`);
  return member;
});
const activeMemberName = $derived(
  activeMember.placeholder
    ? m.team_member_number({ number: memberNumberFormat.format(activeIndex) })
    : getLocale() === "ar"
      ? activeMember.nameAr
      : activeMember.name,
);
const activeMemberRole = $derived(
  activeMember.placeholder
    ? m.team_role_pending()
    : activeMember.role.trim(),
);

const memberMark = $derived(
  activeMember.placeholder
    ? memberNumberFormat.format(activeIndex)
    : activeMember.name
        .split(" ")
        .map((part) => part[0])
        .slice(0, 2)
        .join(""),
);
const activeTick = $derived(
  Math.round(
    (activeIndex / Math.max(teamMembers.length - 1, 1)) *
      (progressTicks.length - 1),
  ),
);

function selectMember(direction: 1 | -1): void {
  clearRotationTimer(false);
  rotationRemaining = rotationDuration;
  slideDirection = direction;
  activeIndex =
    (activeIndex + direction + teamMembers.length) % teamMembers.length;
  syncRotation();
}

function clearRotationTimer(preserveProgress: boolean): void {
  if (rotationTimer === undefined) return;
  window.clearTimeout(rotationTimer);
  if (preserveProgress) {
    rotationRemaining = Math.max(
      0,
      rotationRemaining - (performance.now() - rotationStartedAt),
    );
  }
  rotationTimer = undefined;
}

function scheduleRotation(): void {
  if (
    !isActive ||
    prefersReducedMotion() ||
    pointerInside ||
    hasFocus ||
    rotationTimer !== undefined
  ) {
    return;
  }
  rotationStartedAt = performance.now();
  rotationTimer = window.setTimeout(() => {
    rotationTimer = undefined;
    rotationRemaining = rotationDuration;
    selectMember(1);
  }, rotationRemaining);
}

function syncRotation(): void {
  if (pointerInside || hasFocus) {
    clearRotationTimer(true);
    return;
  }
  scheduleRotation();
}

function startSwipe(event: PointerEvent): void {
  if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
  swipeOrigin = { x: event.clientX, y: event.clientY };
}

function finishSwipe(event: PointerEvent): void {
  if (!swipeOrigin) return;

  const deltaX = event.clientX - swipeOrigin.x;
  const deltaY = event.clientY - swipeOrigin.y;
  swipeOrigin = null;
  if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY) * 1.2)
    return;

  suppressNavigationClick = true;
  window.setTimeout(() => {
    suppressNavigationClick = false;
  }, 350);
  selectMember(deltaX * inlineDirection < 0 ? 1 : -1);
}

function cancelSwipe(): void {
  swipeOrigin = null;
}

function navigateFromButton(direction: 1 | -1): void {
  if (suppressNavigationClick) {
    suppressNavigationClick = false;
    return;
  }
  selectMember(direction);
}

onMount(() => {
  inlineDirection = document.documentElement.dir === "rtl" ? -1 : 1;
  hasMounted = true;
  syncRotation();

  return () => {
    clearRotationTimer(false);
  };
});

$effect(() => {
  if (isActive) syncRotation();
  else clearRotationTimer(true);
});
</script>

<section
	class="team-section"
	aria-labelledby="team-title"
	onpointerenter={() => {
		pointerInside = true;
		syncRotation();
	}}
	onpointerleave={() => {
		pointerInside = false;
		syncRotation();
	}}
	onfocusin={() => {
		hasFocus = true;
		syncRotation();
	}}
	onfocusout={() => {
		hasFocus = false;
		syncRotation();
	}}
>
	<TeamParticlePortrait photos={teamPhotos} {activeIndex} {isActive} />
	<div class="team-header">
		<p class="team-index">
			<span aria-hidden="true">[</span>
			{indexNumberFormat.format(activeIndex + 1)} / {indexNumberFormat.format(teamMembers.length)}
			<span aria-hidden="true">]</span>
		</p>
		<div class="team-progress" aria-hidden="true">
			{#each progressTicks as tick, index (tick)}
				<span class:active={index === activeTick}></span>
			{/each}
		</div>
		<h2 id="team-title">{m.team_title()}</h2>
	</div>

	<div
		class="team-stage"
		bind:this={stage}
		role="group"
		aria-label={m.team_title()}
		onpointerdown={startSwipe}
		onpointerup={finishSwipe}
		onpointercancel={cancelSwipe}
	>
		{#key activeMember.id}
			<article
				class="team-slide"
				in:fly={{
					x: slideDirection * inlineDirection * 48,
					duration: prefersReducedMotion() || !hasMounted ? 0 : 220,
					delay: prefersReducedMotion() || !hasMounted ? 0 : 40,
					opacity: 0.15
				}}
				out:fly={{
					x: slideDirection * inlineDirection * -48,
					duration: prefersReducedMotion() || !hasMounted ? 0 : 180,
					opacity: 0.15
				}}
			>
				<div class="team-visual" aria-hidden="true">
					<span>{memberMark}</span>
				</div>
				<div class="team-member">
					<p class="team-member-label" aria-hidden="true">{m.team_member_label()}</p>
					<h3><TextEncoder text={activeMemberName} active={isActive} /></h3>
					{#if activeMemberRole}
						<p class="team-role"><TextEncoder text={activeMemberRole} active={isActive} /></p>
					{/if}
					<div class="team-rule" aria-hidden="true">
						<span class:paused={pointerInside || hasFocus}></span>
					</div>
				</div>
			</article>
		{/key}

		<p class="team-copy">
			{m.team_description()}
		</p>

		<MagneticNavigationButton
			container={stage}
			{inlineDirection}
			nextLabel={m.team_next_member()}
			previousLabel={m.team_previous_member()}
			onNavigate={navigateFromButton}
		/>
	</div>
</section>

<style>
	.team-section {
		position: relative;
		display: flex;
		min-height: 100svh;
		flex-direction: column;
		justify-content: space-between;
		padding: calc(var(--layout-column-gap) * 2) 0;
		color: var(--foreground-inverse);
	}

	.team-header {
		position: relative;
		z-index: 2;
		align-items: center;
		padding-inline: var(--layout-margin);
		transform: translateY(4.2vw);
	}

	.team-index {
		grid-column: 1 / 4;
		margin: 0;
		font-size: var(--text-meta);
	}

	.team-progress {
		display: flex;
		grid-column: 5 / 9;
		width: 12.5vw;
		align-items: center;
		justify-self: center;
		justify-content: space-between;
	}

	.team-progress span {
		width: 1px;
		height: calc(var(--layout-column-gap) * 0.28);
		background: color-mix(in srgb, var(--foreground-inverse) 35%, transparent);
	}

	.team-progress span.active {
		height: calc(var(--layout-column-gap) * 0.55);
		background: var(--foreground-inverse);
	}

	.team-header h2 {
		grid-column: 12 / -1;
		justify-self: end;
		margin: 0;
		font-size: var(--text-team);
		font-weight: var(--font-weight-regular);
		letter-spacing: 0.32em;
		line-height: 1.2;
		transform: translateY(1.7vw);
		text-transform: uppercase;
	}

	.team-stage {
		position: relative;
		flex: 1;
		min-height: 70svh;
		margin-top: var(--layout-column-gap);
	}

	.team-slide {
		position: absolute;
		inset: 0;
		display: grid;
		grid-template-columns: repeat(var(--layout-columns-count), minmax(0, 1fr));
		align-items: end;
		gap: var(--layout-column-gap);
		padding-inline: var(--layout-margin);
	}

	.team-visual {
		position: absolute;
		inset-block: 4% 10%;
		inset-inline: 14% 30%;
		display: grid;
		place-items: center;
		pointer-events: none;
		transform-style: preserve-3d;
		transform-origin: center;
		will-change: transform;
	}

	.team-visual::before,
	.team-visual::after {
		position: absolute;
		width: 54%;
		aspect-ratio: 1;
		border: 1px solid color-mix(in srgb, var(--foreground-inverse) 25%, transparent);
		border-radius: 50%;
		content: '';
		transform: rotate(-28deg) scaleY(0.42);
	}

	.team-visual::after {
		width: 68%;
		transform: rotate(38deg) scaleY(0.46);
	}

	.team-visual span {
		color: color-mix(in srgb, var(--foreground-inverse) 16%, transparent);
		font-size: var(--text-decorative);
		font-weight: var(--font-weight-regular);
		letter-spacing: -0.08em;
		line-height: 1;
	}

	.team-member {
		position: relative;
		z-index: 2;
		grid-column: 1 / 5;
	}

	.team-member h3 {
		margin: 0;
		font-size: var(--text-body);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-heading);
		line-height: var(--leading-heading);
	}

	.team-role {
		margin: calc(var(--layout-column-gap) * 0.5) 0;
		font-size: var(--text-meta);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
	}

	:global(html[dir='rtl']) .team-section .team-member h3,
	:global(html[dir='rtl']) .team-section .team-role,
	:global(html[dir='rtl']) .team-section .team-copy {
		letter-spacing: 0;
		text-align: start;
	}

	.team-rule {
		position: relative;
		width: calc(var(--layout-column-gap) * 9);
		height: 1px;
		overflow: hidden;
		border-top: 1px solid color-mix(in srgb, var(--foreground-inverse) 65%, transparent);
	}

	.team-rule span {
		position: absolute;
		inset: 0;
		background: var(--foreground-inverse);
		transform: scaleX(0);
		transform-origin: var(--inline-start) center;
		animation: team-progress-fill 3000ms linear forwards;
	}

	.team-rule span.paused {
		animation-play-state: paused;
	}

	@keyframes team-progress-fill {
		to {
			transform: scaleX(1);
		}
	}

	@media (max-width: 811px) {
		.team-section {
			min-height: 92svh;
			padding-block: calc(var(--layout-column-gap) * 2);
		}

		.team-header {
			transform: none;
		}

		.team-index {
			grid-column: 1 / 3;
			font-size: var(--text-meta);
		}

		.team-progress {
			display: none;
		}

		.team-header h2 {
			grid-column: 4 / -1;
			font-size: var(--text-team);
			letter-spacing: 0.22em;
			transform: none;
		}

		.team-stage {
			min-height: 76svh;
			margin-top: calc(var(--layout-column-gap) * 2);
		}

		.team-slide {
			grid-template-rows: 1fr auto;
			align-content: end;
			row-gap: var(--layout-column-gap);
		}

		.team-visual {
			inset-block: 0 28%;
			inset-inline: 0;
		}

		.team-visual span {
			font-size: var(--text-decorative);
		}

		.team-member {
			grid-column: 1 / -1;
		}

		.team-member {
			grid-row: 2;
		}

		.team-role {
			font-size: var(--text-meta);
		}

		.team-member h3 {
			font-size: var(--text-body);
		}

	}

	.team-section {
		position: relative;
		isolation: isolate;
		display: block;
		height: 100%;
		min-height: 100%;
		overflow: hidden;
		padding: calc(var(--nav-height) + clamp(1.25rem, 2.4vw, 2.25rem))
			clamp(2rem, 5vw, 5.25rem) calc(var(--layout-column-gap) * 2);
		background: transparent;
		box-shadow: none;
	}

	.team-section::before,
	.team-section::after {
		position: absolute;
		z-index: -1;
		inset: 0;
		pointer-events: none;
		content: '';
	}

	.team-section::before {
		z-index: 0;
		background:
			radial-gradient(
				ellipse at 50% 48%,
				color-mix(in srgb, var(--effect-mesh-accent-2) 18%, transparent),
				transparent 42%
			),
			radial-gradient(
				ellipse at 84% 78%,
				color-mix(in srgb, var(--effect-mesh-accent-4) 14%, transparent),
				transparent 36%
			);
	}

	.team-section::after {
		z-index: 0;
		background:
			repeating-linear-gradient(
				112deg,
				transparent 0,
				transparent 7.5rem,
				color-mix(in srgb, var(--foreground-inverse) 3%, transparent) 7.56rem,
				transparent 7.62rem
			),
			linear-gradient(180deg, transparent 58%, color-mix(in srgb, #08080a 74%, transparent));
		opacity: 0.62;
	}

	.team-header,
	.team-stage {
		position: relative;
		z-index: 1;
	}

	.team-header {
		position: relative;
		z-index: 4;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(5rem, 12vw) minmax(0, 1fr);
		align-items: start;
		padding-inline: 0;
		transform: none;
	}

	.team-index {
		display: flex;
		grid-column: 1;
		align-items: center;
		gap: 0.5rem;
		margin: 0.4rem 0 0;
		font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
		font-size: var(--text-meta);
		letter-spacing: 0.08em;
	}

	.team-index > span {
		color: var(--effect-mesh-accent-2);
	}

	.team-progress {
		grid-column: 2;
		width: 100%;
		margin-top: 0.65rem;
	}

	.team-header h2 {
		grid-column: 3;
		justify-self: end;
		margin: 0;
		font-size: clamp(2.75rem, 5.2vw, 5.75rem);
		font-weight: var(--font-weight-regular);
		letter-spacing: 0.28em;
		line-height: 0.9;
		transform: none;
	}

	.team-stage {
		position: absolute;
		z-index: 1;
		inset: 0;
		min-height: 0;
		margin: 0;
		overflow: visible;
	}

	.team-slide {
		display: block;
		padding: 0;
	}

	.team-visual {
		inset: 0;
		display: grid;
		place-items: center;
		border-radius: 0;
		background:
			radial-gradient(
				ellipse at 48% 46%,
				color-mix(in srgb, var(--effect-mesh-accent-2) 18%, transparent),
				transparent 55%
			),
			repeating-linear-gradient(
				0deg,
				transparent 0,
				transparent 3.2rem,
				color-mix(in srgb, var(--foreground-inverse) 3.5%, transparent) 3.25rem,
				transparent 3.3rem
			);
		mask-image: radial-gradient(ellipse at center, #000 40%, transparent 100%);
	}

	.team-visual::before,
	.team-visual::after {
		width: min(112vw, 150vh);
		border-color: color-mix(in srgb, var(--effect-mesh-accent-2) 28%, transparent);
		transform: rotate(-24deg) scaleY(0.54);
	}

	.team-visual::after {
		width: min(132vw, 170vh);
		border-color: color-mix(in srgb, var(--foreground-inverse) 18%, transparent);
		transform: rotate(17deg) scaleY(0.36);
	}

	.team-visual span {
		color: color-mix(in srgb, var(--foreground-inverse) 9%, transparent);
		font-size: clamp(18rem, 42vw, 52rem);
		letter-spacing: -0.12em;
		text-shadow: 0 0 5rem color-mix(in srgb, var(--effect-mesh-accent-2) 16%, transparent);
	}

	.team-member {
		position: absolute;
		z-index: 2;
		inset-block-end: clamp(2rem, 6vh, 5rem);
		inset-inline-start: clamp(2rem, 5vw, 5.25rem);
		width: min(32rem, 38%);
		grid-column: auto;
	}

	.team-member-label {
		margin: 0 0 0.65rem;
		color: var(--effect-mesh-accent-2);
		font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
		font-size: clamp(0.5625rem, 0.62vw, 0.6875rem);
		letter-spacing: 0.08em;
	}

	.team-member h3 {
		margin: 0;
		font-size: clamp(0.875rem, 1.05vw, 1.125rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-heading);
		line-height: 1.3;
	}

	.team-role {
		margin: 0.5rem 0 0.75rem;
		font-size: clamp(0.5625rem, 0.65vw, 0.6875rem);
		letter-spacing: 0.08em;
		line-height: 1.5;
		text-transform: uppercase;
	}

	.team-rule {
		width: min(100%, 16rem);
	}

	.team-copy {
		position: absolute;
		z-index: 2;
		inset-block-end: clamp(2rem, 6vh, 5rem);
		inset-inline-end: clamp(2rem, 5vw, 5.25rem);
		width: min(22rem, 30%);
		margin: 0;
		font-size: clamp(0.8125rem, 0.85vw, 0.9375rem);
		line-height: var(--leading-copy);
	}

	@media (max-width: 811px) {
		.team-section {
			height: 100%;
			min-height: 100%;
			padding: calc(var(--nav-height) + clamp(0.75rem, 2.4vw, 1.125rem))
				var(--layout-margin) calc(var(--layout-column-gap) * 1.5);
		}

		.team-header {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto auto;
			row-gap: 0.75rem;
		}

		.team-index {
			grid-column: 1;
			grid-row: 2;
			font-size: var(--text-meta);
		}

		.team-progress {
			display: none;
		}

		.team-header h2 {
			grid-column: 1;
			grid-row: 1;
			justify-self: start;
			font-size: clamp(3rem, 15vw, 5.5rem);
			letter-spacing: 0.15em;
		}

		:global(html[dir='rtl']) .team-section .team-header h2 {
			letter-spacing: 0;
		}

		.team-stage {
			min-height: 0;
			touch-action: pan-y;
		}

		.team-visual {
			inset: 0;
		}

		.team-visual span {
			font-size: clamp(14rem, 60vw, 26rem);
		}

		.team-member {
			inset-block-end: 4%;
			width: 48%;
		}

		.team-member h3 {
			font-size: clamp(0.875rem, 4vw, 1.125rem);
		}

		.team-member-label,
		.team-role {
			font-size: clamp(0.625rem, 2.5vw, 0.6875rem);
		}

		.team-copy {
			display: none;
			inset-block-end: 4%;
			width: 43%;
			font-size: clamp(0.75rem, 2.8vw, 0.8125rem);
		}

	}

	:global(html[dir='rtl']) .team-section .team-header h2,
	:global(html[dir='rtl']) .team-section .team-member-label,
	:global(html[dir='rtl']) .team-section .team-member h3,
	:global(html[dir='rtl']) .team-section .team-role,
	:global(html[dir='rtl']) .team-section .team-copy,
	:global(html[dir='rtl']) .team-section .team-index {
		letter-spacing: 0;
	}

	:global(html[dir='rtl']) .team-section .team-member h3,
	:global(html[dir='rtl']) .team-section .team-role,
	:global(html[dir='rtl']) .team-section .team-copy {
		text-align: start;
	}

</style>
