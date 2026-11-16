<script lang="ts">
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import { teamMembers } from '@mulverse/content/people';
	import { Button, prefersReducedMotion } from '@mulverse/ui';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, getTextDirection } from '#lib/paraglide/runtime.js';

	const rotationDuration = 3000;
	const inlineDirection = getTextDirection(getLocale()) === 'rtl' ? -1 : 1;
	const progressTicks = Array.from({ length: 12 }, (_, index) => index);
	let activeIndex = $state(0);
	let pointerInside = $state(false);
	let hasFocus = $state(false);
	let cursorVisible = $state(false);
	let cursorX = $state(0);
	let cursorY = $state(0);
	let cursorDirection = $state<'previous' | 'next'>('next');
	let slideDirection = $state<1 | -1>(1);
	let stage: HTMLDivElement;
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
		if (prefersReducedMotion() || pointerInside || hasFocus || rotationTimer !== undefined) return;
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
		cursorX = event.clientX - bounds.left;
		cursorY = event.clientY - bounds.top;
		const atInlineEnd =
			inlineDirection === 1 ? cursorX >= bounds.width / 2 : cursorX < bounds.width / 2;
		cursorDirection = atInlineEnd ? 'next' : 'previous';
		cursorVisible = true;
	}

	function navigateFromCursor(): void {
		selectMember(cursorDirection === 'next' ? 1 : -1);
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
		syncRotation();

		return () => {
			clearRotationTimer(false);
		};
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
	<div class="team-header layout-grid-inner">
		<p class="team-index">
			{String(activeIndex + 1).padStart(2, '0')} / {String(teamMembers.length).padStart(2, '0')}
		</p>
		<div class="team-progress" aria-hidden="true">
			{#each progressTicks as tick, index (tick)}
				<span class:active={index === activeTick}></span>
			{/each}
		</div>
		<h2 id="team-title">{m.team_title()}</h2>
	</div>

	<div class="team-stage" bind:this={stage}>
		{#key activeMember.id}
			<article
				class="team-slide"
				in:fly={{
					x: slideDirection * inlineDirection * 64,
					duration: prefersReducedMotion() ? 0 : 320,
					opacity: 0.15
				}}
				out:fly={{
					x: slideDirection * inlineDirection * -64,
					duration: prefersReducedMotion() ? 0 : 320,
					opacity: 0.15
				}}
			>
				<div class="team-visual" aria-hidden="true">
					<span>{memberMark}</span>
				</div>
				<div class="team-member">
					<h3>{activeMemberName}</h3>
					<p class="team-role">{activeMemberRole}</p>
					<div class="team-rule" aria-hidden="true">
						<span class:paused={pointerInside || hasFocus}></span>
					</div>
				</div>
			</article>
		{/key}

		<Button
			class="team-navigation"
			variant="ghost"
			size="icon-lg"
			type="button"
			aria-label={cursorDirection === 'next' ? m.team_next_member() : m.team_previous_member()}
			onpointerenter={updateCursor}
			onpointermove={updateCursor}
			onpointerleave={() => (cursorVisible = false)}
			onkeydown={handleNavigationKeydown}
			onclick={navigateFromCursor}
		>
			{#if cursorVisible}
				<span
					class="team-cursor"
					class:previous={cursorDirection === 'previous'}
					style:left={`${cursorX}px`}
					style:top={`${cursorY}px`}
					aria-hidden="true"
				>
					{cursorDirection === 'next' ? (inlineDirection === 1 ? '→' : '←') : (inlineDirection === 1 ? '←' : '→')}
				</span>
			{/if}
		</Button>
	</div>
</section>

<style>
	.team-section {
		display: flex;
		min-height: 100svh;
		flex-direction: column;
		justify-content: space-between;
		padding: calc(var(--portfolio-layout-columns-gap) * 2) 0;
		color: var(--portfolio-white);
	}

	.team-header {
		position: relative;
		z-index: 2;
		align-items: center;
		padding-inline: var(--portfolio-layout-margin);
		transform: translateY(4.2vw);
	}

	.team-index {
		grid-column: 1 / 4;
		margin: 0;
		font-size: var(--portfolio-type-meta);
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
		height: calc(var(--portfolio-layout-columns-gap) * 0.28);
		background: color-mix(in srgb, var(--portfolio-white) 35%, transparent);
	}

	.team-progress span.active {
		height: calc(var(--portfolio-layout-columns-gap) * 0.55);
		background: var(--portfolio-white);
	}

	.team-header h2 {
		grid-column: 12 / -1;
		justify-self: end;
		margin: 0;
		font-size: var(--portfolio-type-team);
		font-weight: var(--portfolio-weight-regular);
		letter-spacing: 0.32em;
		line-height: 1.2;
		transform: translateY(1.7vw);
		text-transform: uppercase;
	}

	.team-stage {
		position: relative;
		flex: 1;
		min-height: 70svh;
		margin-top: var(--portfolio-layout-columns-gap);
	}

	.team-slide {
		position: absolute;
		inset: 0;
		display: grid;
		grid-template-columns: repeat(var(--portfolio-layout-columns-count), minmax(0, 1fr));
		align-items: end;
		gap: var(--portfolio-layout-columns-gap);
		padding-inline: var(--portfolio-layout-margin);
	}

	.team-visual {
		position: absolute;
		inset-block: 4% 10%;
		inset-inline: 14% 30%;
		display: grid;
		place-items: center;
		pointer-events: none;
	}

	.team-visual::before,
	.team-visual::after {
		position: absolute;
		width: 54%;
		aspect-ratio: 1;
		border: 1px solid color-mix(in srgb, var(--portfolio-white) 25%, transparent);
		border-radius: 50%;
		content: '';
		transform: rotate(-28deg) scaleY(0.42);
	}

	.team-visual::after {
		width: 68%;
		transform: rotate(38deg) scaleY(0.46);
	}

	.team-visual span {
		color: color-mix(in srgb, var(--portfolio-white) 16%, transparent);
		font-size: var(--portfolio-type-decorative);
		font-weight: var(--portfolio-weight-regular);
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
		font-size: var(--portfolio-type-body);
		font-weight: var(--portfolio-weight-medium);
		letter-spacing: var(--portfolio-tracking-heading);
		line-height: var(--portfolio-leading-heading);
	}

	.team-role {
		margin: calc(var(--portfolio-layout-columns-gap) * 0.5) 0;
		font-size: var(--portfolio-type-meta);
		letter-spacing: var(--portfolio-tracking-label);
		text-transform: uppercase;
	}

	.team-rule {
		position: relative;
		width: calc(var(--portfolio-layout-columns-gap) * 9);
		height: 1px;
		overflow: hidden;
		border-top: 1px solid color-mix(in srgb, var(--portfolio-white) 65%, transparent);
	}

	.team-rule span {
		position: absolute;
		inset: 0;
		background: var(--portfolio-white);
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

	:global(.team-navigation) {
		position: absolute;
		z-index: 1;
		inset: 0 0 20%;
		width: 100%;
		height: auto;
		min-height: 0;
		border: 0;
		padding: 0;
		background: transparent;
		color: var(--portfolio-ink);
		cursor: none;
	}

	:global(.team-navigation:hover),
	:global(.team-navigation:active) {
		background: transparent;
		box-shadow: none;
		transform: none;
	}

	:global(.team-navigation:focus-visible) {
		outline: 2px solid var(--portfolio-white);
		outline-offset: 3px;
	}

	.team-cursor {
		position: absolute;
		display: grid;
		width: calc(var(--portfolio-layout-columns-gap) * 6);
		aspect-ratio: 1;
		place-items: center;
		border: 1px solid color-mix(in srgb, var(--portfolio-white) 60%, transparent);
		border-radius: 50%;
		background: var(--portfolio-selection);
		color: var(--portfolio-ink);
		font-size: var(--portfolio-type-menu);
		transform: translate(-50%, -50%);
		pointer-events: none;
		transition:
			left var(--motion-fast) linear,
			top var(--motion-fast) linear,
			background var(--motion-standard) var(--motion-ease-standard);
		will-change: left, top;
	}

	.team-cursor.previous {
		background: var(--portfolio-white);
		color: var(--portfolio-button-foreground);
	}

	@media (max-width: 811px) {
		.team-section {
			min-height: 92svh;
			padding-block: calc(var(--portfolio-layout-columns-gap) * 2);
		}

		.team-header {
			transform: none;
		}

		.team-index {
			grid-column: 1 / 3;
			font-size: var(--portfolio-type-meta);
		}

		.team-progress {
			display: none;
		}

		.team-header h2 {
			grid-column: 4 / -1;
			font-size: var(--portfolio-type-team);
			letter-spacing: 0.22em;
			transform: none;
		}

		.team-stage {
			min-height: 76svh;
			margin-top: calc(var(--portfolio-layout-columns-gap) * 2);
		}

		.team-slide {
			grid-template-rows: 1fr auto;
			align-content: end;
			row-gap: var(--portfolio-layout-columns-gap);
		}

		.team-visual {
			inset-block: 0 28%;
			inset-inline: 0;
		}

		.team-visual span {
			font-size: var(--portfolio-type-decorative);
		}

		:global(.team-navigation) {
			inset: 0 0 40%;
		}

		.team-member {
			grid-column: 1 / -1;
		}

		.team-member {
			grid-row: 2;
		}

		.team-role {
			font-size: var(--portfolio-type-meta);
		}

		.team-member h3 {
			font-size: var(--portfolio-type-body);
		}

		.team-cursor {
			width: calc(var(--portfolio-layout-columns-gap) * 3);
			font-size: var(--portfolio-type-menu);
		}
	}

</style>
