<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";
import { scrollToSection } from "#lib/motion/scroll-manager.js";
import { m } from "#lib/paraglide/messages.js";
import CtaButton from "./cta-button.svelte";
import type {
  AboutCategory,
  CustomEngagementMode,
  CustomShape,
} from "./about-work-section.types.js";

type ObjectOptions = {
  color: string;
  shape: CustomShape;
  active: boolean;
};

type Props = {
  categories?: AboutCategory[];
};

let { categories: overrideCategories }: Props = $props();
let root: HTMLElement;
let articles: (HTMLElement | undefined)[] = [];
let visualCard: HTMLDivElement;
let activeMode = $state<CustomEngagementMode>("all");
let activeIndex = $state(0);
let selectedOptionByCategory = $state<Record<string, number>>({});
let context: gsap.Context | undefined;

const defaultCategories = $derived<AboutCategory[]>([
  {
    id: "applications",
    label: m.custom_pillar_one_label(),
    title: m.custom_pillar_one_title(),
    color: "#2f5bea",
    description: m.custom_pillar_one_desc(),
    shape: "sphere",
    modes: ["new"],
    options: [
      {
        title: m.custom_pillar_one_opt1_title(),
        description: m.custom_pillar_one_opt1_desc(),
      },
      {
        title: m.custom_pillar_one_opt2_title(),
        description: m.custom_pillar_one_opt2_desc(),
      },
      {
        title: m.custom_pillar_one_opt3_title(),
        description: m.custom_pillar_one_opt3_desc(),
      },
    ],
  },
  {
    id: "systems-apis",
    label: m.custom_pillar_two_label(),
    title: m.custom_pillar_two_title(),
    color: "#3f6bf2",
    description: m.custom_pillar_two_desc(),
    shape: "block",
    modes: ["new", "modernize"],
    options: [
      {
        title: m.custom_pillar_two_opt1_title(),
        description: m.custom_pillar_two_opt1_desc(),
      },
      {
        title: m.custom_pillar_two_opt2_title(),
        description: m.custom_pillar_two_opt2_desc(),
      },
      {
        title: m.custom_pillar_two_opt3_title(),
        description: m.custom_pillar_two_opt3_desc(),
      },
    ],
  },
  {
    id: "modernization",
    label: m.custom_pillar_three_label(),
    title: m.custom_pillar_three_title(),
    color: "#1b44c9",
    description: m.custom_pillar_three_desc(),
    shape: "torus",
    modes: ["modernize"],
    options: [
      {
        title: m.custom_pillar_three_opt1_title(),
        description: m.custom_pillar_three_opt1_desc(),
      },
      {
        title: m.custom_pillar_three_opt2_title(),
        description: m.custom_pillar_three_opt2_desc(),
      },
      {
        title: m.custom_pillar_three_opt3_title(),
        description: m.custom_pillar_three_opt3_desc(),
      },
    ],
  },
]);

const allCategories = $derived(overrideCategories ?? defaultCategories);

const visibleCategories = $derived.by(() => {
  const mode = activeMode;
  return mode === "all"
    ? allCategories
    : allCategories.filter((cat) => cat.modes.includes(mode));
});

const safeActiveIndex = $derived(
  Math.min(activeIndex, Math.max(0, visibleCategories.length - 1)),
);

const activeCategory = $derived(visibleCategories[safeActiveIndex] ?? allCategories[0]);

const modeTabs = $derived<{ id: CustomEngagementMode; label: string }[]>([
  { id: "all", label: m.custom_mode_all() },
  { id: "new", label: m.custom_mode_new() },
  { id: "modernize", label: m.custom_mode_modernize() },
]);

const journeySteps = $derived([
  {
    num: m.custom_journey_step1_num(),
    title: m.custom_journey_step1_title(),
    desc: m.custom_journey_step1_desc(),
  },
  {
    num: m.custom_journey_step2_num(),
    title: m.custom_journey_step2_title(),
    desc: m.custom_journey_step2_desc(),
  },
  {
    num: m.custom_journey_step3_num(),
    title: m.custom_journey_step3_title(),
    desc: m.custom_journey_step3_desc(),
  },
  {
    num: m.custom_journey_step4_num(),
    title: m.custom_journey_step4_title(),
    desc: m.custom_journey_step4_desc(),
  },
]);

function sculptObject(node: HTMLCanvasElement, initialOptions: ObjectOptions) {
  if (prefersReducedMotion()) {
    return {
      update() {},
      destroy() {},
    };
  }

  let disposed = false;
  let frame = 0;
  let options = initialOptions;
  let cleanupScene = (): void => {};
  let updateScene: (next: ObjectOptions) => void = (next) => {
    options = next;
  };

  const init = async (): Promise<void> => {
    const [THREE, { RoundedBoxGeometry }] = await Promise.all([
      import("three"),
      import("three/addons/geometries/RoundedBoxGeometry.js"),
    ]);
    if (disposed) return;

    const renderer = new THREE.WebGLRenderer({
      canvas: node,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.z = 5.4;

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.4);
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
    keyLight.position.set(-3, 5, 5);
    const accentLight = new THREE.PointLight(0x2f5bea, 42);
    accentLight.position.set(3.5, -2, 3.5);
    scene.add(ambientLight, keyLight, accentLight);

    const makeGeometry = (shape: CustomShape) => {
      if (shape === "sphere") return new THREE.IcosahedronGeometry(1.62, 2);
      if (shape === "block") return new RoundedBoxGeometry(2.55, 2.55, 2.55, 6, 0.28);
      return new THREE.TorusKnotGeometry(1.12, 0.34, 128, 24, 2, 3);
    };

    const material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(options.color),
      roughness: 0.24,
      metalness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });

    const wireMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });

    const coreMesh = new THREE.Mesh(makeGeometry(options.shape), material);
    const wireMesh = new THREE.Mesh(coreMesh.geometry, wireMaterial);
    wireMesh.scale.setScalar(1.06);

    const group = new THREE.Group();
    group.add(coreMesh, wireMesh);
    group.rotation.x = 0.24;
    scene.add(group);

    let inView = false;
    let lastFrame = 0;

    const render = (time: number): void => {
      frame = 0;
      if (disposed || !inView || !options.active) return;
      if (time - lastFrame > 24) {
        group.rotation.y += 0.0045;
        group.rotation.z = Math.sin(time * 0.0007) * 0.12;
        renderer.render(scene, camera);
        lastFrame = time;
      }
      frame = window.requestAnimationFrame(render);
    };

    const startRendering = (): void => {
      if (!disposed && inView && options.active && !frame) {
        frame = window.requestAnimationFrame(render);
      }
    };

    const resizeObserver = new ResizeObserver(([entry]) => {
      if (!entry || disposed) return;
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

    updateScene = (nextOptions) => {
      if (nextOptions.color !== options.color) {
        material.color.set(nextOptions.color);
      }
      if (nextOptions.shape !== options.shape) {
        const nextGeo = makeGeometry(nextOptions.shape);
        coreMesh.geometry.dispose();
        coreMesh.geometry = nextGeo;
        wireMesh.geometry = nextGeo;
      }
      options = nextOptions;
      renderer.render(scene, camera);
      startRendering();
    };

    cleanupScene = () => {
      if (frame) window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      coreMesh.geometry.dispose();
      material.dispose();
      wireMaterial.dispose();
      renderer.dispose();
    };

    startRendering();
  };

  void init();

  return {
    update(nextOptions: ObjectOptions) {
      updateScene(nextOptions);
    },
    destroy() {
      disposed = true;
      cleanupScene();
    },
  };
}

function bindArticle(node: HTMLElement, index: number) {
  articles[index] = node;
  return {
    destroy() {
      articles[index] = undefined;
    },
  };
}

function activate(index: number): void {
  if (index === activeIndex) return;
  activeIndex = index;
  if (!visualCard || prefersReducedMotion()) return;

  const inlineDirection = document.documentElement.dir === "rtl" ? -1 : 1;
  const animate = (): void => {
    gsap.fromTo(
      visualCard,
      { xPercent: inlineDirection * -6, yPercent: 4, scale: 0.96 },
      {
        xPercent: 0,
        yPercent: 0,
        scale: 1,
        duration: 0.45,
        ease: "power3.out",
        overwrite: true,
      },
    );
  };
  if (context) context.add(animate);
  else animate();
}

function selectMode(mode: CustomEngagementMode): void {
  activeMode = mode;
  activeIndex = 0;
  window.setTimeout(() => ScrollTrigger.refresh(), 50);
}

function getSelectedOptionIndex(category: AboutCategory): number {
  const index = selectedOptionByCategory[category.id] ?? 0;
  return Math.min(index, Math.max(0, category.options.length - 1));
}

function setSelectedOption(categoryId: string, optionIndex: number): void {
  selectedOptionByCategory = {
    ...selectedOptionByCategory,
    [categoryId]: optionIndex,
  };
}

onMount(() => {
  const mobile = window.matchMedia("(max-width: 900px)");

  const setupScrollTriggers = (): void => {
    context?.revert();
    context = undefined;
    if (mobile.matches) return;

    context = gsap.context(() => {
      const syncActiveCategory = (): void => {
        const center = window.innerHeight * 0.48;
        const visibleArticles = articles.slice(0, visibleCategories.length);
        const index = visibleArticles.findIndex((article) => {
          if (!article) return false;
          const bounds = article.getBoundingClientRect();
          return bounds.top <= center && bounds.bottom > center;
        });
        if (index >= 0) activate(index);
      };

      ScrollTrigger.create({
        trigger: root,
        scroller: document.getElementById("main-content") ?? undefined,
        start: "top bottom",
        end: "bottom top",
        onUpdate: syncActiveCategory,
        onRefresh: syncActiveCategory,
        invalidateOnRefresh: true,
      });
      syncActiveCategory();
    }, root);
  };

  setupScrollTriggers();
  mobile.addEventListener("change", setupScrollTriggers);

  return () => {
    mobile.removeEventListener("change", setupScrollTriggers);
    context?.revert();
    context = undefined;
  };
});
</script>

<section id="custom-software" class="custom-section" bind:this={root}>
	<div class="custom-header layout-grid-inner">
		<div class="custom-heading-left">
			<p class="custom-eyebrow">{m.custom_eyebrow()}</p>
			<h2 class="custom-title">{m.custom_heading()}</h2>
		</div>
		<div class="custom-heading-right">
			<p class="custom-intro">{m.custom_intro()}</p>
			<div class="custom-modes" role="tablist" aria-label={m.custom_eyebrow()}>
				{#each modeTabs as tab (tab.id)}
					<button
						type="button"
						role="tab"
						class="custom-mode-tab"
						class:active={activeMode === tab.id}
						aria-selected={activeMode === tab.id}
						onclick={() => selectMode(tab.id)}
					>
						{tab.label}
					</button>
				{/each}
			</div>
		</div>
	</div>

	<div class="custom-layout layout-block-inner">
		<div class="visual-column">
			<div class="visual-sticky">
				<div
					class="sculpture-stage"
					bind:this={visualCard}
					style:--object-color={activeCategory.color}
				>
					<div class="sculpture-canvas-wrap" aria-hidden="true">
						<div class="sculpture-glow"></div>
						<canvas
							class="sculpture-canvas"
							use:sculptObject={{
								color: activeCategory.color,
								shape: activeCategory.shape,
								active: true,
							}}
						></canvas>
					</div>

					<div class="sculpture-hud">
						<div class="sculpture-hud-meta">
							<span class="sculpture-index">
								0{safeActiveIndex + 1} / 0{visibleCategories.length}
							</span>
							<span class="sculpture-label">{activeCategory.label}</span>
						</div>
						<p class="sculpture-title">{activeCategory.title}</p>
						<div class="sculpture-pills">
							{#each visibleCategories as cat, idx (cat.id)}
								<button
									type="button"
									class="sculpture-dot"
									class:active={idx === safeActiveIndex}
									aria-label={cat.label}
									onclick={() => {
										activate(idx);
										articles[idx]?.scrollIntoView({
											behavior: prefersReducedMotion() ? "auto" : "smooth",
											block: "center",
										});
									}}
								>
									{cat.label}
								</button>
							{/each}
						</div>
					</div>
				</div>
			</div>
		</div>

		<div class="pillar-column">
			{#each visibleCategories as category, index (category.id)}
				{@const selectedOptIdx = getSelectedOptionIndex(category)}
				{@const selectedOpt = category.options[selectedOptIdx] ?? category.options[0]}
				<article
					class="pillar-card"
					class:is-active={index === safeActiveIndex}
					use:bindArticle={index}
					onmouseenter={() => activate(index)}
				>
					<div class="pillar-head">
						<span class="pillar-index">0{index + 1}</span>
						<span class="pillar-tag">{category.label}</span>
					</div>
					<h3 class="pillar-title">{category.title}</h3>
					<p class="pillar-desc">{category.description}</p>

					<div class="pillar-options" role="group" aria-label={category.label}>
						{#each category.options as option, optIdx (option.title)}
							<button
								type="button"
								class="pillar-option-btn"
								class:active={selectedOptIdx === optIdx}
								aria-expanded={selectedOptIdx === optIdx}
								onclick={() => {
									activate(index);
									setSelectedOption(category.id, optIdx);
								}}
								onfocus={() => {
									activate(index);
									setSelectedOption(category.id, optIdx);
								}}
							>
								<span class="option-title-wrap">
									<svg class="option-arrow" viewBox="0 0 16 16" aria-hidden="true">
										<path d="M1 8h13M8 2l6 6-6 6" />
									</svg>
									<span>{option.title}</span>
								</span>
							</button>
						{/each}
					</div>

					{#if selectedOpt}
						<div class="pillar-detail-box">
							<p class="detail-title">{selectedOpt.title}</p>
							<p class="detail-desc">{selectedOpt.description}</p>
						</div>
					{/if}
				</article>
			{/each}
		</div>
	</div>

	<div class="journey-strip layout-block-inner">
		<div class="journey-head">
			<p class="journey-heading">{m.custom_journey_heading()}</p>
			<CtaButton
				href="#contact"
				label={m.custom_cta()}
				onclick={(event) => {
					event.preventDefault();
					scrollToSection("#contact");
				}}
			/>
		</div>

		<div class="journey-grid">
			{#each journeySteps as step (step.num)}
				<div class="journey-card">
					<span class="journey-num">{step.num}</span>
					<h4 class="journey-title">{step.title}</h4>
					<p class="journey-desc">{step.desc}</p>
				</div>
			{/each}
		</div>
	</div>
</section>

<style>
	.custom-section {
		position: relative;
		padding: calc(var(--layout-column-gap) * 2.5) 0
			calc(var(--layout-column-gap) * 3);
		background: var(--canvas);
		border-top: 1px solid var(--border);
	}

	.custom-header {
		align-items: start;
		row-gap: 1.5rem;
		padding-bottom: calc(var(--layout-column-gap) * 1.6);
	}

	.custom-heading-left {
		grid-column: 1 / 9;
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
	}

	.custom-eyebrow,
	.journey-heading {
		margin: 0;
		color: var(--brand-primary);
		font-size: var(--text-label);
		font-weight: var(--font-weight-semibold);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
	}

	:global(html[dir='rtl']) .custom-eyebrow,
	:global(html[dir='rtl']) .journey-heading,
	:global(html[dir='rtl']) .sculpture-label,
	:global(html[dir='rtl']) .pillar-tag {
		letter-spacing: 0;
	}

	.custom-title {
		margin: 0;
		font-size: var(--text-display);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-display);
		line-height: var(--leading-display);
	}

	.custom-heading-right {
		grid-column: 10 / 17;
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
	}

	.custom-intro {
		margin: 0;
		color: var(--muted-foreground);
		font-size: var(--text-lead);
		line-height: var(--leading-copy);
	}

	.custom-modes {
		display: flex;
		flex-wrap: wrap;
		gap: 0.55rem;
	}

	.custom-mode-tab {
		padding: 0.55rem 1.05rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-full);
		background: transparent;
		color: var(--muted-foreground);
		font-size: var(--text-label);
		font-weight: var(--font-weight-medium);
		cursor: pointer;
		transition:
			background-color var(--duration-normal) var(--ease-standard),
			border-color var(--duration-normal) var(--ease-standard),
			color var(--duration-normal) var(--ease-standard);
	}

	.custom-mode-tab:hover {
		border-color: var(--foreground);
		color: var(--foreground);
	}

	.custom-mode-tab.active {
		border-color: var(--foreground);
		background: var(--foreground);
		color: var(--background);
	}

	.custom-layout {
		display: grid;
		grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
		gap: clamp(1.5rem, 3vw, 3.5rem);
		align-items: start;
	}

	.visual-column {
		position: relative;
		align-self: stretch;
	}

	.visual-sticky {
		position: sticky;
		top: calc(var(--nav-height) + 1.5rem);
	}

	.sculpture-stage {
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		min-height: clamp(24rem, 36vw, 35rem);
		padding: clamp(1.25rem, 2vw, 1.85rem);
		overflow: hidden;
		border: 1px solid color-mix(in srgb, var(--brand-foreground) 12%, transparent);
		border-radius: clamp(1rem, 2vw, 1.75rem);
		background:
			radial-gradient(
				circle at 75% 24%,
				color-mix(in srgb, var(--object-color, var(--brand-primary)) 32%, transparent),
				transparent 52%
			),
			linear-gradient(155deg, #0b0d14 0%, #06070b 65%, #030305 100%);
		color: var(--brand-foreground);
	}

	.sculpture-canvas-wrap {
		position: relative;
		flex: 1 1 auto;
		min-height: clamp(14rem, 22vw, 22rem);
		display: grid;
		place-items: center;
	}

	.sculpture-glow {
		position: absolute;
		width: 65%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: radial-gradient(
			circle,
			color-mix(in srgb, var(--object-color, var(--brand-primary)) 44%, transparent),
			transparent 70%
		);
		filter: blur(18px);
		pointer-events: none;
	}

	.sculpture-canvas {
		position: relative;
		z-index: 1;
		display: block;
		width: 100%;
		height: 100%;
	}

	.sculpture-hud {
		position: relative;
		z-index: 2;
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
		padding-top: 1rem;
		border-top: 1px solid color-mix(in srgb, var(--brand-foreground) 12%, transparent);
	}

	.sculpture-hud-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.sculpture-index {
		font-size: var(--text-meta);
		font-weight: var(--font-weight-bold);
		color: var(--brand-primary);
	}

	.sculpture-label {
		font-size: var(--text-meta);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
		color: color-mix(in srgb, var(--brand-foreground) 72%, transparent);
	}

	.sculpture-title {
		margin: 0;
		font-size: clamp(1rem, 1.35vw, 1.25rem);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-heading);
	}

	.sculpture-pills {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
		padding-top: 0.25rem;
	}

	.sculpture-dot {
		padding: 0.28rem 0.7rem;
		border: 1px solid color-mix(in srgb, var(--brand-foreground) 18%, transparent);
		border-radius: var(--radius-full);
		background: transparent;
		color: color-mix(in srgb, var(--brand-foreground) 72%, transparent);
		font-size: var(--text-meta);
		cursor: pointer;
		transition:
			background-color var(--duration-normal) var(--ease-standard),
			border-color var(--duration-normal) var(--ease-standard),
			color var(--duration-normal) var(--ease-standard);
	}

	.sculpture-dot.active {
		border-color: var(--brand-primary);
		background: var(--brand-primary);
		color: var(--brand-foreground);
	}

	.pillar-column {
		display: flex;
		flex-direction: column;
		gap: clamp(1.25rem, 2.2vw, 2rem);
	}

	.pillar-card {
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
		padding: clamp(1.25rem, 2.2vw, 2rem);
		border: 1px solid var(--border);
		border-radius: clamp(0.85rem, 1.5vw, 1.35rem);
		background: color-mix(in srgb, var(--canvas) 95%, var(--foreground));
		transition:
			border-color var(--duration-normal) var(--ease-standard),
			box-shadow var(--duration-normal) var(--ease-standard);
	}

	.pillar-card.is-active {
		border-color: var(--brand-primary);
		box-shadow: var(--shadow-sm);
	}

	.pillar-head {
		display: flex;
		align-items: center;
		gap: 0.65rem;
	}

	.pillar-index {
		font-size: var(--text-meta);
		font-weight: var(--font-weight-bold);
		color: var(--brand-primary);
	}

	.pillar-tag {
		font-size: var(--text-meta);
		font-weight: var(--font-weight-semibold);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
		color: var(--muted-foreground);
	}

	.pillar-title {
		margin: 0;
		font-size: clamp(1.25rem, 1.85vw, 1.75rem);
		font-weight: var(--font-weight-semibold);
		line-height: var(--leading-heading);
	}

	.pillar-desc {
		margin: 0;
		color: var(--muted-foreground);
		font-size: var(--text-body);
		line-height: var(--leading-copy);
	}

	.pillar-options {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		padding-top: 0.25rem;
	}

	.pillar-option-btn {
		display: inline-flex;
		align-items: center;
		padding: 0.5rem 0.9rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-full);
		background: var(--canvas);
		color: var(--foreground);
		font-size: var(--text-label);
		font-weight: var(--font-weight-medium);
		text-align: start;
		cursor: pointer;
		transition:
			background-color var(--duration-normal) var(--ease-standard),
			border-color var(--duration-normal) var(--ease-standard),
			color var(--duration-normal) var(--ease-standard);
	}

	.pillar-option-btn:hover {
		border-color: var(--foreground);
	}

	.pillar-option-btn.active {
		border-color: var(--brand-primary);
		background: var(--brand-primary);
		color: var(--brand-foreground);
	}

	.option-title-wrap {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
	}

	.option-arrow {
		width: 0.85rem;
		height: 0.85rem;
		flex: 0 0 auto;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.65;
		transform: scaleX(var(--inline-direction));
	}

	.pillar-detail-box {
		padding: 1rem 1.15rem;
		border-radius: 0.85rem;
		border: 1px solid color-mix(in srgb, var(--brand-primary) 28%, var(--border));
		background: color-mix(in srgb, var(--brand-primary) 6%, var(--canvas));
	}

	.detail-title {
		margin: 0 0 0.25rem;
		font-size: var(--text-body);
		font-weight: var(--font-weight-semibold);
		line-height: var(--leading-heading);
	}

	.detail-desc {
		margin: 0;
		color: var(--muted-foreground);
		font-size: var(--text-body);
		line-height: var(--leading-copy);
	}

	.journey-strip {
		margin-top: calc(var(--layout-column-gap) * 2);
		padding-top: calc(var(--layout-column-gap) * 1.4);
		border-top: 1px solid var(--border);
	}

	.journey-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 1.35rem;
	}

	.journey-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(0.85rem, 1.3vw, 1.25rem);
	}

	.journey-card {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		padding: clamp(1rem, 1.5vw, 1.4rem);
		border: 1px solid var(--border);
		border-radius: 0.85rem;
		background: var(--canvas);
	}

	.journey-num {
		font-size: var(--text-meta);
		font-weight: var(--font-weight-bold);
		color: var(--brand-primary);
	}

	.journey-title {
		margin: 0;
		font-size: var(--text-lead);
		font-weight: var(--font-weight-semibold);
		line-height: var(--leading-heading);
	}

	.journey-desc {
		margin: 0;
		color: var(--muted-foreground);
		font-size: var(--text-body);
		line-height: var(--leading-copy);
	}

	@media (max-width: 1024px) {
		.custom-heading-left,
		.custom-heading-right {
			grid-column: 1 / -1;
		}

		.custom-layout {
			grid-template-columns: 1fr;
		}

		.visual-sticky {
			position: relative;
			top: 0;
		}

		.sculpture-stage {
			min-height: 20rem;
		}

		.sculpture-canvas-wrap {
			min-height: 13rem;
		}

		.journey-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 640px) {
		.journey-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
