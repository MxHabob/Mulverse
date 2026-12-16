<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";
import { scrollToSection } from "#lib/motion/scroll-manager.js";
import { m } from "#lib/paraglide/messages.js";
import CtaButton from "./cta-button.svelte";
import { revealWords } from "./motion.js";
import type { AboutCategory, CustomShape } from "./about-work-section.types.js";

type ObjectOptions = {
  shape: CustomShape;
  active: boolean;
};

let root: HTMLElement;
let chapters: (HTMLElement | undefined)[] = [];
let visualHost: HTMLDivElement;
let activeIndex = $state(0);
let context: gsap.Context | undefined;

const categories = $derived<AboutCategory[]>([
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

const allCapabilities = $derived(
  categories.flatMap((category) =>
    category.options.map((option) => ({
      pillar: category.label,
      title: option.title,
      description: option.description,
    })),
  ),
);

const journeySteps = $derived([
  {
    title: m.custom_journey_step1_title(),
    desc: m.custom_journey_step1_desc(),
  },
  {
    title: m.custom_journey_step2_title(),
    desc: m.custom_journey_step2_desc(),
  },
  {
    title: m.custom_journey_step3_title(),
    desc: m.custom_journey_step3_desc(),
  },
  {
    title: m.custom_journey_step4_title(),
    desc: m.custom_journey_step4_desc(),
  },
]);

const activeCategory = $derived(categories[activeIndex] ?? categories[0]);

function splitWords(text: string): string[] {
  return text.trim().split(/\s+/u).filter(Boolean);
}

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

    let renderer: InstanceType<typeof THREE.WebGLRenderer>;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: node,
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.z = 5.4;

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.0);
    keyLight.position.set(-3, 5, 5);
    const rimLight = new THREE.PointLight(0x4b74ff, 28, 14);
    rimLight.position.set(3.5, -2.5, 3);
    scene.add(ambientLight, keyLight, rimLight);

    const makeGeometry = (shape: CustomShape) => {
      if (shape === "sphere") return new THREE.IcosahedronGeometry(1.58, 2);
      if (shape === "block")
        return new RoundedBoxGeometry(2.45, 2.45, 2.45, 6, 0.28);
      return new THREE.TorusKnotGeometry(1.08, 0.32, 128, 24, 2, 3);
    };

    const material = new THREE.MeshPhysicalMaterial({
      color: 0x5c606d,
      roughness: 0.18,
      metalness: 0.28,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    });

    const wireMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });

    const coreMesh = new THREE.Mesh(makeGeometry(options.shape), material);
    const wireMesh = new THREE.Mesh(coreMesh.geometry, wireMaterial);
    wireMesh.scale.setScalar(1.08);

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
        group.rotation.y += 0.004;
        group.rotation.z = Math.sin(time * 0.0006) * 0.12;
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

function bindChapter(node: HTMLElement, index: number) {
  chapters[index] = node;
  return {
    destroy() {
      chapters[index] = undefined;
    },
  };
}

function activate(index: number): void {
  if (index === activeIndex) return;
  activeIndex = index;
  if (!visualHost || prefersReducedMotion()) return;

  const animate = (): void => {
    gsap.fromTo(
      visualHost,
      { scale: 0.94, autoAlpha: 0.72 },
      {
        scale: 1,
        autoAlpha: 1,
        duration: 0.55,
        ease: "power3.out",
        overwrite: true,
      },
    );
  };
  if (context) context.add(animate);
  else animate();
}

onMount(() => {
  const mobile = window.matchMedia("(max-width: 900px)");

  const setupScrollTriggers = (): void => {
    context?.revert();
    context = undefined;
    if (mobile.matches) return;

    context = gsap.context(() => {
      const syncActiveChapter = (): void => {
        const center = window.innerHeight * 0.48;
        const index = chapters.findIndex((chapter) => {
          if (!chapter) return false;
          const bounds = chapter.getBoundingClientRect();
          return bounds.top <= center && bounds.bottom > center;
        });
        if (index >= 0) activate(index);
      };

      ScrollTrigger.create({
        trigger: root,
        scroller: document.getElementById("main-content") ?? undefined,
        start: "top bottom",
        end: "bottom top",
        onUpdate: syncActiveChapter,
        onRefresh: syncActiveChapter,
        invalidateOnRefresh: true,
      });
      syncActiveChapter();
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
	<span class="custom-watermark" aria-hidden="true">{m.custom_eyebrow()}</span>

	<header class="custom-header layout-grid-inner">
		<h2 class="custom-title" use:revealWords={{ once: true }}>
			{#each splitWords(m.custom_heading()) as word, index (index)}
				<span data-word>{word}{index < splitWords(m.custom_heading()).length - 1 ? ' ' : ''}</span>
			{/each}
		</h2>
		<p class="custom-intro">{m.custom_intro()}</p>
	</header>

	<div class="custom-monograph layout-block-inner">
		<div class="visual-column" aria-hidden="true">
			<div class="visual-sticky">
				<div class="sculpture-space" bind:this={visualHost}>
					<canvas
						class="sculpture-canvas"
						use:sculptObject={{
							shape: activeCategory.shape,
							active: true,
						}}
					></canvas>
				</div>
				<p class="sculpture-caption">{activeCategory.label}</p>
			</div>
		</div>

		<div class="chapters-column">
			{#each categories as category, index (category.id)}
				<div
					class="chapter-block"
					class:is-active={index === activeIndex}
					use:bindChapter={index}
				>
					<p class="chapter-kicker">{category.label}</p>
					<h3 class="chapter-title">{category.title}</h3>
					<p class="chapter-desc">{category.description}</p>
				</div>
			{/each}
		</div>
	</div>

	<div class="capabilities-index layout-block-inner">
		<ol class="discipline-list">
			{#each allCapabilities as item (item.title)}
				<li class="discipline-row layout-grid-inner">
					<span class="discipline-pillar">{item.pillar}</span>
					<span class="discipline-title">{item.title}</span>
					<span class="discipline-desc">{item.description}</span>
				</li>
			{/each}
		</ol>
	</div>

	<div class="journey-strip layout-block-inner">
		<p class="journey-kicker">{m.custom_journey_heading()}</p>
		<div class="journey-row">
			{#each journeySteps as step (step.title)}
				<div class="journey-item">
					<h4 class="journey-title">{step.title}</h4>
					<p class="journey-desc">{step.desc}</p>
				</div>
			{/each}
		</div>
		<div class="custom-cta-wrap">
			<CtaButton
				href="#contact"
				label={m.custom_cta()}
				onclick={(event) => {
					event.preventDefault();
					scrollToSection("#contact");
				}}
			/>
		</div>
	</div>
</section>

<style>
	.custom-section {
		position: relative;
		isolation: isolate;
		overflow: clip;
		padding: calc(var(--layout-column-gap) * 3) 0
			calc(var(--layout-column-gap) * 3.5);
		background: var(--canvas);
	}

	.custom-watermark {
		position: absolute;
		z-index: -1;
		top: 3%;
		inset-inline-start: -0.02em;
		color: color-mix(in srgb, var(--foreground) 4%, transparent);
		font-size: clamp(7rem, 20vw, 24rem);
		font-weight: var(--font-weight-semibold);
		letter-spacing: -0.07em;
		line-height: 0.85;
		pointer-events: none;
		white-space: nowrap;
		text-transform: uppercase;
	}

	:global(html[dir='rtl']) .custom-watermark,
	:global(html[dir='rtl']) .custom-title,
	:global(html[dir='rtl']) .custom-intro,
	:global(html[dir='rtl']) .chapter-kicker,
	:global(html[dir='rtl']) .chapter-title,
	:global(html[dir='rtl']) .discipline-pillar,
	:global(html[dir='rtl']) .discipline-title,
	:global(html[dir='rtl']) .journey-kicker,
	:global(html[dir='rtl']) .sculpture-caption {
		letter-spacing: 0;
	}

	.custom-header {
		align-items: end;
		row-gap: calc(var(--layout-column-gap) * 0.8);
		padding-bottom: calc(var(--layout-column-gap) * 2.5);
	}

	.custom-title {
		grid-column: 1 / 10;
		margin: 0;
		font-size: var(--text-display);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-display);
		line-height: var(--leading-display);
	}

	.custom-title [data-word] {
		display: inline-block;
	}

	.custom-intro {
		grid-column: 11 / -1;
		max-width: 26rem;
		margin: 0;
		margin-inline-start: auto;
		font-size: var(--text-label);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-label);
		line-height: var(--leading-copy);
		text-transform: uppercase;
	}

	.custom-monograph {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: calc(var(--layout-column-gap) * 1.5);
		align-items: start;
	}

	.visual-column {
		position: relative;
		align-self: stretch;
	}

	.visual-sticky {
		position: sticky;
		top: calc(var(--nav-height) + 2rem);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.25rem;
	}

	.sculpture-space {
		position: relative;
		width: min(32vw, 30rem);
		aspect-ratio: 1;
		border-radius: 50%;
		background: radial-gradient(
			circle at 50% 45%,
			color-mix(in srgb, var(--effect-wave-secondary) 32%, transparent),
			color-mix(in srgb, var(--effect-wave-primary) 10%, transparent) 55%,
			transparent 74%
		);
	}

	.sculpture-canvas {
		display: block;
		width: 100%;
		height: 100%;
	}

	.sculpture-caption {
		margin: 0;
		color: var(--muted-foreground);
		font-size: var(--text-meta);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
	}

	.chapters-column {
		display: flex;
		flex-direction: column;
	}

	.chapter-block {
		display: flex;
		min-height: 52svh;
		flex-direction: column;
		justify-content: center;
		gap: 0.95rem;
		padding-block: calc(var(--layout-column-gap) * 1.4);
		opacity: 0.55;
		transition: opacity var(--duration-slow) var(--ease-standard);
	}

	.chapter-block.is-active {
		opacity: 1;
	}

	.chapter-kicker {
		margin: 0;
		color: var(--muted-foreground);
		font-size: var(--text-meta);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
	}

	.chapter-title {
		margin: 0;
		font-size: var(--text-heading);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-heading);
		line-height: var(--leading-heading);
	}

	.chapter-desc {
		margin: 0;
		max-width: 34rem;
		color: var(--muted-foreground);
		font-size: var(--text-lead);
		font-weight: var(--font-weight-regular);
		line-height: var(--leading-copy);
	}

	.capabilities-index {
		margin-top: calc(var(--layout-column-gap) * 2.5);
	}

	.discipline-list {
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--border);
	}

	.discipline-row {
		align-items: baseline;
		padding-block: clamp(1.15rem, 2vw, 1.85rem);
		border-bottom: 1px solid var(--border);
		transition: border-color var(--duration-normal) var(--ease-standard);
	}

	.discipline-row:hover {
		border-bottom-color: var(--foreground);
	}

	.discipline-pillar {
		grid-column: 1 / 4;
		color: var(--muted-foreground);
		font-size: var(--text-meta);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
	}

	.discipline-title {
		grid-column: 4 / 10;
		font-size: clamp(1.15rem, 1.8vw, 1.65rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-heading);
		line-height: var(--leading-heading);
	}

	.discipline-desc {
		grid-column: 10 / -1;
		color: var(--muted-foreground);
		font-size: var(--text-body);
		line-height: var(--leading-copy);
	}

	.journey-strip {
		margin-top: calc(var(--layout-column-gap) * 2.8);
	}

	.journey-kicker {
		margin: 0 0 calc(var(--layout-column-gap) * 0.9);
		color: var(--muted-foreground);
		font-size: var(--text-label);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
	}

	.journey-row {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(1.25rem, 2.5vw, 2.5rem);
	}

	.journey-item {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		padding-top: 1.1rem;
		border-top: 1px solid var(--border);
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

	.custom-cta-wrap {
		display: flex;
		justify-content: center;
		padding-top: calc(var(--layout-column-gap) * 2.4);
	}

	@media (max-width: 900px) {
		.custom-title,
		.custom-intro {
			grid-column: 1 / -1;
			max-width: none;
			margin: 0;
		}

		.custom-monograph {
			grid-template-columns: 1fr;
		}

		.visual-sticky {
			position: relative;
			top: 0;
		}

		.sculpture-space {
			width: min(68vw, 22rem);
		}

		.chapter-block {
			min-height: 0;
			opacity: 1;
			padding-block: 1.5rem;
		}

		.discipline-pillar,
		.discipline-title,
		.discipline-desc {
			grid-column: 1 / -1;
		}

		.discipline-row {
			row-gap: 0.4rem;
		}

		.journey-row {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 600px) {
		.journey-row {
			grid-template-columns: 1fr;
		}
	}
</style>
