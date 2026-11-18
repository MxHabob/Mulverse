<script lang="ts">
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import { teamMembers } from '@mulverse/content/people';
	import { prefersReducedMotion } from '@mulverse/ui';
	import { m } from '#lib/paraglide/messages.js';
	import TextEncoder from './text-encoder.svelte';

	let { isActive = true }: { isActive?: boolean } = $props();

	const rotationDuration = 3000;
	const progressTicks = Array.from({ length: 12 }, (_, index) => index);
	let inlineDirection = $state<-1 | 1>(1);
	let activeIndex = $state(0);
	let pointerInside = $state(false);
	let hasFocus = $state(false);
	let cursorVisible = $state(false);
	let cursorX = $state(0);
	let cursorY = $state(0);
	let cursorDirection = $state<'previous' | 'next'>('next');
	let slideDirection = $state<1 | -1>(1);
	let hasMounted = $state(false);
	let swipeOrigin: { x: number; y: number } | null = null;
	let suppressNavigationClick = false;
	let stage: HTMLDivElement;
	let navigationButton: HTMLButtonElement;
	let restingCursorX = 0;
	let restingCursorY = 0;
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
			? m.team_member_number({ number: String(activeIndex).padStart(2, '0') })
			: activeMember.name
	);
	const activeMemberRole = $derived(
		activeMember.placeholder ? m.team_role_pending() : m.team_role_founder()
	);

	const memberMark = $derived(
		activeMember.placeholder
			? String(activeIndex).padStart(2, '0')
			: activeMember.name
					.split(' ')
					.map((part) => part[0])
					.slice(0, 2)
					.join('')
	);
	const activeTick = $derived(
		Math.round((activeIndex / Math.max(teamMembers.length - 1, 1)) * (progressTicks.length - 1))
	);

	function selectMember(direction: 1 | -1): void {
		clearRotationTimer(false);
		rotationRemaining = rotationDuration;
		slideDirection = direction;
		activeIndex = (activeIndex + direction + teamMembers.length) % teamMembers.length;
		syncRotation();
	}

	function clearRotationTimer(preserveProgress: boolean): void {
		if (rotationTimer === undefined) return;
		window.clearTimeout(rotationTimer);
		if (preserveProgress) {
			rotationRemaining = Math.max(0, rotationRemaining - (performance.now() - rotationStartedAt));
		}
		rotationTimer = undefined;
	}

	function scheduleRotation(): void {
		if (!isActive || prefersReducedMotion() || pointerInside || hasFocus || rotationTimer !== undefined) {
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

	function updateCursor(event: PointerEvent): void {
		const bounds = stage.getBoundingClientRect();
		const pointerX = event.clientX - bounds.left;
		const pointerY = event.clientY - bounds.top;
		const radius = navigationButton.offsetWidth / 2 + 8;
		cursorX = Math.min(Math.max(pointerX, radius), bounds.width - radius);
		cursorY = Math.min(Math.max(pointerY, radius), bounds.height - radius);
		const atInlineEnd =
			inlineDirection === 1 ? pointerX >= bounds.width / 2 : pointerX < bounds.width / 2;
		cursorDirection = atInlineEnd ? 'next' : 'previous';
		cursorVisible = true;
	}

	function resetCursor(): void {
		const bounds = stage.getBoundingClientRect();
		restingCursorX = bounds.width * 0.82;
		restingCursorY = bounds.height * 0.68;
		cursorX = restingCursorX;
		cursorY = restingCursorY;
		cursorDirection = 'next';
		cursorVisible = false;
	}

	function navigateFromCursor(): void {
		selectMember(cursorDirection === 'next' ? 1 : -1);
	}

	function startSwipe(event: PointerEvent): void {
		if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
		swipeOrigin = { x: event.clientX, y: event.clientY };
	}

	function finishSwipe(event: PointerEvent): void {
		if (!swipeOrigin) return;

		const deltaX = event.clientX - swipeOrigin.x;
		const deltaY = event.clientY - swipeOrigin.y;
		swipeOrigin = null;
		if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY) * 1.2) return;

		suppressNavigationClick = true;
		window.setTimeout(() => {
			suppressNavigationClick = false;
		}, 350);
		selectMember(deltaX * inlineDirection < 0 ? 1 : -1);
	}

	function cancelSwipe(): void {
		swipeOrigin = null;
	}

	function handleNavigationClick(): void {
		if (suppressNavigationClick) {
			suppressNavigationClick = false;
			return;
		}
		navigateFromCursor();
	}

	function handleNavigationKeydown(event: KeyboardEvent): void {
		if (event.key === 'ArrowLeft') {
			event.preventDefault();
			selectMember(inlineDirection === 1 ? -1 : 1);
		} else if (event.key === 'ArrowRight') {
			event.preventDefault();
			selectMember(inlineDirection === 1 ? 1 : -1);
		}
	}

	onMount(() => {
		inlineDirection = document.documentElement.dir === 'rtl' ? -1 : 1;
		hasMounted = true;
		resetCursor();
		window.addEventListener('resize', resetCursor);
		syncRotation();

		return () => {
			window.removeEventListener('resize', resetCursor);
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
	<div class="team-header">
		<p class="team-index">
			<span aria-hidden="true">[</span>
			{String(activeIndex + 1).padStart(3, '0')} / {String(teamMembers.length).padStart(3, '0')}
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
		onpointerenter={updateCursor}
		onpointermove={updateCursor}
		onpointerleave={resetCursor}
	>
		{#key activeMember.id}
			<article
				class="team-slide"
				in:fly={{
					x: slideDirection * inlineDirection * 64,
					duration: prefersReducedMotion() || !hasMounted ? 0 : 240,
					delay: prefersReducedMotion() || !hasMounted ? 0 : 240,
					opacity: 0.15
				}}
				out:fly={{
					x: slideDirection * inlineDirection * -64,
					duration: prefersReducedMotion() || !hasMounted ? 0 : 240,
					opacity: 0.15
				}}
			>
				<div class="team-visual" aria-hidden="true">
					<span>{memberMark}</span>
				</div>
				<div class="team-member">
					<p class="team-member-label" aria-hidden="true">{m.team_member_label()}</p>
					<h3><TextEncoder text={activeMemberName} active={isActive} /></h3>
					<p class="team-role"><TextEncoder text={activeMemberRole} active={isActive} /></p>
					<div class="team-rule" aria-hidden="true">
						<span class:paused={pointerInside || hasFocus}></span>
					</div>
				</div>
			</article>
		{/key}

		<p class="team-copy">
			{m.team_description()}
		</p>

		<button
			class="team-navigation"
			class:visible={cursorVisible}
			bind:this={navigationButton}
			type="button"
			aria-label={cursorDirection === 'next' ? m.team_next_member() : m.team_previous_member()}
			style:left={`${cursorX}px`}
			style:top={`${cursorY}px`}
			onfocus={() => (cursorVisible = true)}
			onblur={() => (cursorVisible = false)}
			onkeydown={handleNavigationKeydown}
			onclick={handleNavigationClick}
		>
			<svg
				class:previous={cursorDirection === 'previous'}
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M5 12h14M13 6l6 6-6 6" />
			</svg>
		</button>
	</div>
</section>

<style>
	.team-section {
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

	.team-navigation {
		position: absolute;
		z-index: 3;
		inset: 0;
		display: grid;
		width: 100%;
		height: 100%;
		min-height: 0;
		border: 0;
		padding: 0;
		appearance: none;
		font: inherit;
		background: transparent;
		color: var(--foreground-inverse);
		cursor: pointer;
	}

	.team-navigation:hover,
	.team-navigation:active {
		background: transparent;
		box-shadow: none;
		transform: none;
	}

	.team-navigation:focus-visible {
		outline: none;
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

		.team-navigation {
			inset: 0 0 40%;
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
		padding: calc(var(--nav-height) + clamp(4.5rem, 6.8vw, 7rem))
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

	.team-navigation {
		position: absolute;
		z-index: 5;
		inset: auto;
		display: grid;
		width: clamp(4.5rem, 7vw, 6.5rem);
		height: auto;
		min-height: 0;
		aspect-ratio: 1;
		place-items: center;
		border: 1px solid color-mix(in srgb, var(--effect-mesh-accent-2) 72%, var(--foreground-inverse));
		border-radius: 50%;
		padding: 0;
		appearance: none;
		background: var(--effect-mesh-accent-2);
		color: var(--effect-fluid-background);
		cursor: pointer;
		opacity: 0;
		pointer-events: none;
		transform: translate(-50%, -50%);
		transition:
			left 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			top 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
			opacity 180ms ease-out,
			transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
		will-change: left, top;
	}

	.team-navigation.visible,
	.team-navigation:focus-visible {
		opacity: 1;
		pointer-events: auto;
	}

	.team-navigation:hover,
	.team-navigation:active {
		background: var(--effect-mesh-accent-2);
		box-shadow: none;
	}

	.team-navigation:hover {
		transform: translate(-50%, -50%) scale(1.06);
	}

	.team-navigation:active {
		transform: translate(-50%, -50%) scale(0.96);
	}

	.team-navigation:focus-visible {
		outline: 2px solid var(--foreground-inverse);
		outline-offset: 4px;
	}

	.team-navigation svg {
		width: 48%;
		height: 48%;
		transition: transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.team-navigation svg.previous {
		transform: scaleX(-1);
	}

	@media (prefers-reduced-motion: reduce) {
		.team-navigation,
		.team-navigation svg {
			transition: none;
		}
	}

	@media (max-width: 811px) {
		.team-section {
			height: 100%;
			min-height: 100%;
			padding: calc(var(--nav-height) + clamp(1rem, 3.8vw, 1.5rem))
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
			inset-block-end: 4%;
			width: 43%;
			font-size: clamp(0.75rem, 2.8vw, 0.8125rem);
		}

		.team-navigation {
			width: clamp(4.25rem, 17vw, 5.5rem);
			touch-action: pan-y;
		}

		@media (hover: none) {
			.team-navigation,
			.team-navigation.visible {
				opacity: 0;
				pointer-events: none;
				transition: transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
			}

			.team-navigation:focus-visible {
				opacity: 1;
				pointer-events: auto;
			}
		}
	}

</style>
