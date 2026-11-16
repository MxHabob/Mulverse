<script lang="ts">
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import { Button, prefersReducedMotion } from '@mulverse/ui';
	import { revealWords } from './motion.js';
	import type { AboutCategory, AboutOption } from './about-work-section.types.js';

	type ObjectOptions = {
		label: string;
		color: string;
		shape: 'sphere' | 'block';
		active: boolean;
	};

	type Props = {
		title: string;
		variant: 'services' | 'process';
		categories: AboutCategory[];
	};

	let { title, variant, categories }: Props = $props();
	let root: HTMLElement;
	let articles: (HTMLElement | undefined)[] = [];
	let desktopObject: HTMLDivElement;
	let activeIndex = $state(0);
	let hoveredOption = $state<AboutOption | null>(null);

	function drawObjectTexture(context: CanvasRenderingContext2D, options: ObjectOptions): void {
		const { width, height } = context.canvas;
		const gradient = context.createLinearGradient(0, 0, width, height);
		gradient.addColorStop(0, options.color);
		gradient.addColorStop(0.5, options.color);
		gradient.addColorStop(1, '#141414');
		context.fillStyle = gradient;
		context.fillRect(0, 0, width, height);

		context.globalAlpha = 0.22;
		for (let row = 0; row < 7; row += 1) {
			const x = (row * 173) % width;
			const y = (row * 97) % height;
			const glow = context.createRadialGradient(x, y, 0, x, y, width * 0.3);
			glow.addColorStop(0, '#ffffff');
			glow.addColorStop(1, 'transparent');
			context.fillStyle = glow;
			context.fillRect(0, 0, width, height);
		}

		context.globalAlpha = 0.8;
		context.fillStyle = '#111111';
		context.font = 'italic 74px "Inter Variable", sans-serif';
		for (let row = 0; row < 5; row += 1) {
			const y = 60 + row * 112;
			const offset = row % 2 ? -120 : 0;
			for (let column = -1; column < 5; column += 1) {
				context.fillText(options.label, column * 250 + offset, y);
			}
		}
		context.globalAlpha = 1;
	}

	function magicObject(node: HTMLCanvasElement, initialOptions: ObjectOptions) {
		const renderer = new THREE.WebGLRenderer({
			canvas: node,
			alpha: true,
			antialias: true,
			powerPreference: 'low-power'
		});
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
		renderer.outputColorSpace = THREE.SRGBColorSpace;

		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
		camera.position.z = 5;

		const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
		const keyLight = new THREE.DirectionalLight(0xffffff, 3);
		keyLight.position.set(-3, 5, 5);
		const fillLight = new THREE.PointLight(0xffffff, 30);
		fillLight.position.set(4, -2, 4);
		scene.add(ambientLight, keyLight, fillLight);

		const textureCanvas = document.createElement('canvas');
		textureCanvas.width = 1024;
		textureCanvas.height = 512;
		const context = textureCanvas.getContext('2d');
		if (!context) throw new Error('Unable to create the About section texture canvas.');
		drawObjectTexture(context, initialOptions);

		const texture = new THREE.CanvasTexture(textureCanvas);
		texture.colorSpace = THREE.SRGBColorSpace;
		texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
		const material = new THREE.MeshPhysicalMaterial({
			map: texture,
			roughness: 0.36,
			metalness: 0.16,
			clearcoat: 0.8,
			clearcoatRoughness: 0.18
		});
		const geometry =
			initialOptions.shape === 'sphere'
				? new THREE.SphereGeometry(1.65, 64, 48)
				: new RoundedBoxGeometry(2.8, 2.8, 2.8, 7, 0.2);
		const mesh = new THREE.Mesh(geometry, material);
		mesh.rotation.x = 0.12;
		scene.add(mesh);

		let options = initialOptions;
		let inView = false;
		let frame = 0;
		let lastFrame = 0;

		const render = (time: number): void => {
			frame = 0;
			if (!inView || !options.active) return;
			if (time - lastFrame > 30) {
				mesh.rotation.y += 0.0025;
				renderer.render(scene, camera);
				lastFrame = time;
			}
			frame = window.requestAnimationFrame(render);
		};
		const startRendering = (): void => {
			if (inView && options.active && !frame) frame = window.requestAnimationFrame(render);
		};
		const resizeObserver = new ResizeObserver(([entry]) => {
			if (!entry) return;
			const { width, height } = entry.contentRect;
			if (!width || !height) return;
			renderer.setSize(width, height, false);
			camera.aspect = width / height;
			camera.updateProjectionMatrix();
			renderer.render(scene, camera);
		});
		resizeObserver.observe(node);

		const intersectionObserver = new IntersectionObserver(([entry]) => {
			inView = Boolean(entry?.isIntersecting);
			if (inView) startRendering();
			else if (frame) {
				window.cancelAnimationFrame(frame);
				frame = 0;
			}
		});
		intersectionObserver.observe(node);

		return {
			update(nextOptions: ObjectOptions) {
				const textureChanged =
					nextOptions.label !== options.label || nextOptions.color !== options.color;
				if (textureChanged) {
					drawObjectTexture(context, nextOptions);
					texture.needsUpdate = true;
				}
				if (nextOptions.shape !== options.shape) {
					mesh.geometry.dispose();
					mesh.geometry =
						nextOptions.shape === 'sphere'
							? new THREE.SphereGeometry(1.65, 64, 48)
							: new RoundedBoxGeometry(2.8, 2.8, 2.8, 7, 0.2);
				}
				options = nextOptions;
				startRendering();
			},
			destroy() {
				if (frame) window.cancelAnimationFrame(frame);
				resizeObserver.disconnect();
				intersectionObserver.disconnect();
				mesh.geometry.dispose();
				material.dispose();
				texture.dispose();
				renderer.dispose();
			}
		};
	}

	function bindArticle(node: HTMLElement, index: number) {
		articles[index] = node;
		return {
			destroy() {
				articles[index] = undefined;
			}
		};
	}

	function activate(index: number): void {
		if (index === activeIndex) return;
		activeIndex = index;
		if (!desktopObject) return;

		if (prefersReducedMotion()) {
			gsap.set(desktopObject, { xPercent: 0, yPercent: 0, autoAlpha: 1 });
			return;
		}

		const initial =
			variant === 'services' ? { yPercent: -100, xPercent: 0 } : { yPercent: 0, xPercent: -100 };
		gsap.fromTo(
			desktopObject,
			{ ...initial, autoAlpha: 0 },
			{ xPercent: 0, yPercent: 0, autoAlpha: 1, duration: 1, ease: 'bounce.out', overwrite: true }
		);
	}

	onMount(() => {
		gsap.registerPlugin(ScrollTrigger);

		const mobile = window.matchMedia('(max-width: 811px)');
		let context: gsap.Context | undefined;

		const setupScrollTriggers = (): void => {
			context?.revert();
			if (mobile.matches) return;

			context = gsap.context(() => {
				const syncActiveCategory = (): void => {
					const center = window.innerHeight * 0.5;
					const index = articles.findIndex((article) => {
						if (!article) return false;
						const bounds = article.getBoundingClientRect();
						return bounds.top <= center && bounds.bottom > center;
					});
					if (index >= 0) activate(index);
				};

				gsap.set(desktopObject, { xPercent: 0, yPercent: 0, autoAlpha: 1 });
				ScrollTrigger.create({
					trigger: root,
					scroller: document.getElementById('main-content') ?? undefined,
					start: 'top bottom',
					end: 'bottom top',
					onUpdate: syncActiveCategory,
					onRefresh: syncActiveCategory,
					invalidateOnRefresh: true
				});
				syncActiveCategory();
			}, root);
		};

		setupScrollTriggers();
		mobile.addEventListener('change', setupScrollTriggers);

		return () => {
			mobile.removeEventListener('change', setupScrollTriggers);
			context?.revert();
		};
	});
</script>

<section class="work-section" class:services-section={variant === 'services'} bind:this={root}>
	<div class="work-heading" use:revealWords>
		<h2>
			{#each title.split(' ') as word, index (`${index}-${word}`)}
				<span data-word>{word}{index < title.split(' ').length - 1 ? ' ' : ''}</span>
			{/each}
		</h2>
	</div>
	<div class="work-layout">
		<div class="visual-column" aria-hidden="true">
			<div class="visual-sticky">
				<div
					class="work-object"
					class:sphere={variant === 'services'}
					class:block={variant === 'process'}
					bind:this={desktopObject}
					style:--object-color={categories[activeIndex].color}
				>
					<canvas
						class="object-canvas"
						use:magicObject={{
							label: categories[activeIndex].label,
							color: categories[activeIndex].color,
							shape: variant === 'services' ? 'sphere' : 'block',
							active: true
						}}
					></canvas>
				</div>
			</div>
		</div>

		<div class="category-column">
			{#each categories as category, index (category.title)}
				<article class="category" use:bindArticle={index}>
					<div class="mobile-object" aria-hidden="true" style:--object-color={category.color}>
						<div class="work-object" class:sphere={variant === 'services'} class:block={variant === 'process'}>
							<canvas
								class="object-canvas"
								use:magicObject={{
									label: category.label,
									color: category.color,
									shape: variant === 'services' ? 'sphere' : 'block',
									active: true
								}}
							></canvas>
						</div>
					</div>
					<div class="category-copy">
						<h3>{category.title}</h3>
						<p class="category-description">{category.description}</p>
						<div class="options">
							{#each category.options as option (option.title)}
								<Button
									class="option"
									variant="ghost"
									size="sm"
									type="button"
									onpointerenter={() => (hoveredOption = option)}
									onpointerleave={() => (hoveredOption = null)}
									onfocus={() => (hoveredOption = option)}
									onblur={() => (hoveredOption = null)}
								>
									<svg class="option-arrow" viewBox="0 0 16 16" aria-hidden="true">
										<path d="M1 8h13M8 2l6 6-6 6" />
									</svg>
									<span>{option.title}</span>
								</Button>
							{/each}
						</div>
					</div>
				</article>
			{/each}
		</div>
	</div>

	<div class="hover-detail" class:visible={hoveredOption !== null} aria-hidden={hoveredOption === null}>
		<p>{hoveredOption ? hoveredOption.title : ''}</p>
		<p>{hoveredOption ? hoveredOption.description : ''}</p>
	</div>
</section>

<style>
	.work-section {
		position: relative;
		overflow: clip;
		padding: calc(var(--portfolio-layout-columns-gap) * 2) 0
			calc(var(--portfolio-layout-columns-gap) * 5);
		background: transparent;
	}

	.work-heading {
		position: relative;
		z-index: 1;
		padding: 0 var(--portfolio-layout-margin) calc(var(--portfolio-layout-columns-gap) * 2);
		background: var(--portfolio-surface);
	}

	.work-heading h2 {
		margin: 0;
		font-size: var(--portfolio-type-display);
		font-weight: var(--portfolio-weight-medium);
		letter-spacing: var(--portfolio-tracking-display);
		line-height: var(--portfolio-leading-display);
	}

	.work-heading h2 [data-word] {
		display: inline-block;
	}

	.work-layout {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	.visual-column {
		position: relative;
		grid-column: 1;
		grid-row: 1;
	}

	.services-section .visual-column {
		grid-column: 2;
	}

	.visual-sticky {
		position: sticky;
		top: 0;
		width: 100%;
		height: 100svh;
	}

	.visual-sticky .work-object {
		position: absolute;
		top: 5vw;
		inset-inline-start: 20%;
	}

	.visual-sticky .work-object.block {
		inset-inline-start: 0;
	}

	.work-object {
		position: relative;
		display: grid;
		width: min(27vw, 27rem);
		aspect-ratio: 1;
		overflow: hidden;
		place-items: center;
		background:
			radial-gradient(ellipse at 30% 22%, rgb(255 255 255 / 90%) 0 2%, transparent 18%),
			radial-gradient(ellipse at 35% 30%, color-mix(in srgb, var(--object-color), white 28%), transparent 48%),
			radial-gradient(ellipse at 66% 70%, rgb(0 0 0 / 70%), transparent 53%),
			linear-gradient(135deg, var(--object-color), color-mix(in srgb, var(--object-color), black 35%));
		box-shadow:
			inset -1.5vw -1vw 2.6vw rgb(0 0 0 / 38%),
			inset 0.8vw 0.5vw 1.4vw rgb(255 255 255 / 30%),
			0 2vw 5vw rgb(0 0 0 / 12%);
	}

	.object-canvas {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
	}

	.work-object.sphere {
		border-radius: 50%;
	}

	.work-object.block {
		width: min(27vw, 27rem);
		border-radius: clamp(1rem, 2.5vw, 2.8rem);
	}

	.category-column {
		grid-column: 2;
		grid-row: 1;
		background: var(--portfolio-surface);
		box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 5) var(--portfolio-surface);
	}

	.services-section .category-column {
		grid-column: 1;
	}

	.category {
		display: flex;
		min-height: 75svh;
		flex-direction: column;
		gap: calc(var(--portfolio-layout-columns-gap) * 2);
		padding: calc(var(--portfolio-layout-columns-gap) * 4) 0;
	}

	.category-copy {
		display: flex;
		width: 100%;
		flex-direction: column;
		gap: calc(var(--portfolio-layout-columns-gap) * 2);
	}

	.category h3 {
		margin: 0;
		font-size: var(--portfolio-type-lead);
		font-weight: var(--portfolio-weight-medium);
		line-height: var(--portfolio-leading-copy);
	}

	.category-description {
		max-width: 80%;
		margin: 0;
		font-size: var(--portfolio-type-body);
		font-weight: var(--portfolio-weight-medium);
		line-height: var(--portfolio-leading-copy);
	}

	.options {
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--portfolio-layout-columns-gap);
	}

	:global(.option) {
		display: flex;
		align-items: center;
		gap: calc(var(--portfolio-layout-columns-gap) * 0.5);
		border: 0;
		padding: 0;
		background: transparent;
		color: inherit;
		font-size: var(--portfolio-type-body);
		font-weight: var(--portfolio-weight-medium);
		line-height: var(--portfolio-leading-copy);
		text-align: start;
		cursor: pointer;
	}

	.option-arrow {
		width: 0.8vw;
		height: 0.8vw;
		flex: 0 0 auto;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		transform: scaleX(var(--inline-direction));
		transition: transform 350ms ease;
	}

	:global(.option:hover) .option-arrow,
	:global(.option:focus-visible) .option-arrow {
		transform: translateX(calc(var(--inline-direction) * 0.25em)) scaleX(var(--inline-direction));
	}

	:global(.option:focus-visible) {
		outline: 1px solid currentColor;
		outline-offset: 0.3em;
	}

	.mobile-object {
		display: none;
	}

	.hover-detail {
		position: fixed;
		z-index: 3;
		inset-inline-end: var(--portfolio-layout-margin);
		bottom: calc(var(--portfolio-layout-columns-gap) * 2);
		display: flex;
		width: 25%;
		flex-direction: column;
		gap: calc(var(--portfolio-layout-columns-gap) * 0.5);
		padding: calc(var(--portfolio-layout-columns-gap) * 0.5);
		color: var(--portfolio-white);
		mix-blend-mode: difference;
		opacity: 0;
		pointer-events: none;
		transform: translateY(1rem);
		transition:
			opacity 300ms ease,
			transform 300ms ease;
	}

	.hover-detail.visible {
		opacity: 1;
		transform: translateY(0);
	}

	.hover-detail p {
		margin: 0;
		font-size: var(--portfolio-type-body);
		line-height: var(--portfolio-leading-copy);
	}

	.hover-detail p:first-child {
		font-weight: var(--portfolio-weight-semibold);
	}

	@media (max-width: 811px) {
		.work-section {
			padding-top: calc(var(--portfolio-layout-columns-gap) * 2);
			padding-bottom: calc(var(--portfolio-layout-columns-gap) * 2);
		}

		.work-heading {
			padding-bottom: calc(var(--portfolio-layout-columns-gap) * 2);
		}

		.work-heading h2 {
			font-size: var(--portfolio-type-display);
			line-height: var(--portfolio-leading-display);
		}

		.work-layout {
			display: block;
		}

		.visual-column {
			display: none;
		}

		.category-column,
		.services-section .category-column {
			background: transparent;
			box-shadow: none;
		}

		.category {
			min-height: 0;
			gap: 0;
			padding: 0;
		}

		.mobile-object {
			position: relative;
			display: grid;
			width: 100%;
			height: 79vw;
			place-items: center;
			overflow: hidden;
			border-radius: calc(var(--portfolio-layout-columns-gap) * 0.5);
			box-shadow: 0 0 0 calc(var(--portfolio-layout-columns-gap) * 0.5) var(--portfolio-surface);
			background: transparent;
		}

		.work-object,
		.work-object.block {
			width: 48vw;
			max-width: 24rem;
			box-shadow:
				inset -5vw -4vw 10vw rgb(0 0 0 / 38%),
				inset 3vw 2vw 6vw rgb(255 255 255 / 30%),
				0 2vw 5vw rgb(0 0 0 / 12%);
		}

		.work-object.block {
			width: 72vw;
		}

		.category-copy {
			gap: calc(var(--portfolio-layout-columns-gap) * 2);
			padding: calc(var(--portfolio-layout-columns-gap) * 2) 0;
			background: var(--portfolio-surface);
		}

		.category h3 {
			font-size: var(--portfolio-type-lead);
			line-height: var(--portfolio-leading-copy);
		}

		.category-description,
		:global(.option),
		.hover-detail p {
			max-width: 100%;
			font-size: var(--portfolio-type-body);
			line-height: var(--portfolio-leading-copy);
		}

		.options {
			gap: var(--portfolio-layout-columns-gap);
		}

		.option-arrow {
			width: 1.8vw;
			height: 1.8vw;
		}

		.hover-detail {
			inset-inline-end: var(--portfolio-layout-margin);
			bottom: var(--portfolio-layout-columns-gap);
			width: 50%;
		}
	}
</style>
