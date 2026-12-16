<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";
import { scrollToSection } from "#lib/motion/scroll-manager.js";
import { m } from "#lib/paraglide/messages.js";
import CtaButton from "./cta-button.svelte";
import { reveal, revealWords } from "./motion.js";
import type {
  AboutCategory,
  CustomEngagementMode,
  CustomShape,
} from "./about-work-section.types.js";

type ReactorOptions = {
  shape: CustomShape;
  progress: number;
};

let root: HTMLElement;
let watermark: HTMLSpanElement;
let theater: HTMLElement;
let activeIndex = $state(0);
let engagementMode = $state<CustomEngagementMode>("all");
let scrollProgress = $state(0);
let manualLockUntil = 0;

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
      modes: category.modes,
    })),
  ),
);

const engagementModes = $derived<
  { id: CustomEngagementMode; label: string }[]
>([
  { id: "all", label: m.custom_mode_all() },
  { id: "new", label: m.custom_mode_new() },
  { id: "modernize", label: m.custom_mode_modernize() },
]);

function selectMode(mode: CustomEngagementMode): void {
  engagementMode = mode;
  if (mode === "new") selectAct(0);
  else if (mode === "modernize") selectAct(2);
}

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

function selectAct(index: number): void {
  manualLockUntil = Date.now() + 1200;
  activeIndex = index;
}

function cosmicReactor(node: HTMLCanvasElement, initialOptions: ReactorOptions) {
  const reduced = prefersReducedMotion();
  let disposed = false;
  let frame = 0;
  let options = initialOptions;
  let cleanupScene = (): void => {};
  let updateScene: (next: ReactorOptions) => void = (next) => {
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
    camera.position.z = 5.9;

    const ambientLight = new THREE.AmbientLight(0xd9e2ff, 1.45);
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
    keyLight.position.set(-3.2, 4.8, 5.2);
    const cobaltRim = new THREE.PointLight(0x3a6cff, 34, 15);
    cobaltRim.position.set(3.6, -2.4, 3.2);
    const iceRim = new THREE.PointLight(0xc2d4ff, 16, 12);
    iceRim.position.set(-3.4, -2.8, 2.5);
    scene.add(ambientLight, keyLight, cobaltRim, iceRim);

    const makeCoreGeometry = (shape: CustomShape) => {
      if (shape === "sphere") return new THREE.IcosahedronGeometry(1.32, 2);
      if (shape === "block")
        return new RoundedBoxGeometry(2.02, 2.02, 2.02, 6, 0.26);
      return new THREE.TorusKnotGeometry(0.92, 0.28, 128, 24, 2, 3);
    };

    const coreMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x454d63,
      roughness: 0.16,
      metalness: 0.34,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      iridescence: 0.55,
      iridescenceIOR: 1.35,
    });

    const cageMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });

    const coreMesh = new THREE.Mesh(makeCoreGeometry(options.shape), coreMaterial);
    const cageMesh = new THREE.Mesh(coreMesh.geometry, cageMaterial);
    cageMesh.scale.setScalar(1.08);

    const equatorGeo = new THREE.TorusGeometry(2.02, 0.015, 16, 120);
    const equatorMat = new THREE.MeshBasicMaterial({
      color: 0x5c85ff,
      transparent: true,
      opacity: 0.72,
    });
    const equatorRing = new THREE.Mesh(equatorGeo, equatorMat);
    equatorRing.rotation.x = Math.PI * 0.41;

    const satelliteGeo = new THREE.TorusGeometry(1.68, 0.011, 12, 96);
    const satelliteMat = new THREE.MeshBasicMaterial({
      color: 0xe6ecff,
      transparent: true,
      opacity: 0.36,
    });
    const satelliteRing = new THREE.Mesh(satelliteGeo, satelliteMat);
    satelliteRing.rotation.y = Math.PI * 0.34;
    satelliteRing.rotation.x = -Math.PI * 0.24;

    const dustCount = 340;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      const angle = (i / dustCount) * Math.PI * 2 * 3;
      const radius = 1.9 + ((i * 37) % 100) * 0.014;
      const elevation = Math.sin(i * 1.7) * 0.55;
      dustPositions[i * 3] = Math.cos(angle) * radius;
      dustPositions[i * 3 + 1] = elevation;
      dustPositions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(dustPositions, 3),
    );
    const dustMat = new THREE.PointsMaterial({
      color: 0xb7cbff,
      size: 0.028,
      transparent: true,
      opacity: 0.65,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);

    const coreGroup = new THREE.Group();
    coreGroup.add(coreMesh, cageMesh);

    const orbiterGeo = new THREE.SphereGeometry(0.082, 16, 12);
    const orbiterMat = new THREE.MeshStandardMaterial({
      color: 0x7aa2ff,
      emissive: 0x2f5bea,
      emissiveIntensity: 0.9,
      roughness: 0.16,
      metalness: 0.5,
    });
    const orbiterMesh = new THREE.Mesh(orbiterGeo, orbiterMat);
    orbiterMesh.position.set(2.02, 0, 0);
    equatorRing.add(orbiterMesh);

    const shockGeo = new THREE.RingGeometry(1.18, 1.24, 72);
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0x6b90ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    });
    const shockRing = new THREE.Mesh(shockGeo, shockMat);
    shockRing.rotation.x = Math.PI * 0.25;

    const reactorGroup = new THREE.Group();
    reactorGroup.add(coreGroup, equatorRing, satelliteRing, dustPoints, shockRing);
    reactorGroup.rotation.x = 0.22;
    scene.add(reactorGroup);

    let inView = false;
    let lastFrame = 0;
    let morphPulse = 1;

    const drawFrame = (time: number): void => {
      const scrollSpin = options.progress * Math.PI * 1.6;
      const t = time * 0.00055;
      coreGroup.rotation.y = t + scrollSpin;
      coreGroup.rotation.z = Math.sin(t * 1.2) * 0.14;
      equatorRing.rotation.z = -t * 0.8 + scrollSpin * 0.45;
      satelliteRing.rotation.z = t * 1.15 - scrollSpin * 0.65;
      dustPoints.rotation.y = t * 0.35 + scrollSpin * 0.25;

      if (morphPulse < 1) {
        morphPulse = Math.min(1, morphPulse + 0.055);
        const eased = 1 - (1 - morphPulse) ** 3;
        coreGroup.scale.setScalar(0.88 + 0.12 * eased);
        shockRing.scale.setScalar(0.82 + 1.85 * eased);
        shockMat.opacity = (1 - morphPulse) * 0.72;
      } else {
        shockMat.opacity = 0;
      }
      renderer.render(scene, camera);
    };

    const render = (time: number): void => {
      frame = 0;
      if (disposed || !inView || reduced) return;
      if (time - lastFrame > 22) {
        drawFrame(time);
        lastFrame = time;
      }
      frame = window.requestAnimationFrame(render);
    };

    const startRendering = (): void => {
      if (reduced) {
        drawFrame(0);
        return;
      }
      if (!disposed && inView && !frame) {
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
      drawFrame(performance.now());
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
        const nextGeo = makeCoreGeometry(nextOptions.shape);
        coreMesh.geometry.dispose();
        coreMesh.geometry = nextGeo;
        cageMesh.geometry = nextGeo;
        morphPulse = 0;
      }
      options = nextOptions;
      if (reduced || !inView) {
        drawFrame(performance.now());
      } else {
        startRendering();
      }
    };

    cleanupScene = () => {
      if (frame) window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      coreMesh.geometry.dispose();
      coreMaterial.dispose();
      cageMaterial.dispose();
      equatorGeo.dispose();
      equatorMat.dispose();
      satelliteGeo.dispose();
      satelliteMat.dispose();
      orbiterGeo.dispose();
      orbiterMat.dispose();
      shockGeo.dispose();
      shockMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
    };

    startRendering();
  };

  void init();

  return {
    update(nextOptions: ReactorOptions) {
      updateScene(nextOptions);
    },
    destroy() {
      disposed = true;
      cleanupScene();
    },
  };
}

onMount(() => {
  if (prefersReducedMotion()) return;

  const matchMedia = gsap.matchMedia();
  const scroller = document.getElementById("main-content") ?? undefined;

  matchMedia.add("(min-width: 900px)", () => {
    const dir = document.documentElement.dir === "rtl" ? -1 : 1;
    const context = gsap.context(() => {
      if (watermark) {
        gsap.fromTo(
          watermark,
          { xPercent: dir * -10 },
          {
            xPercent: dir * 10,
            ease: "none",
            scrollTrigger: {
              trigger: root,
              scroller,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
              invalidateOnRefresh: true,
            },
          },
        );
      }

      if (theater) {
        ScrollTrigger.create({
          trigger: theater,
          scroller,
          start: "top top",
          end: () => `+=${Math.round((scroller?.clientHeight ?? window.innerHeight) * 2.1)}`,
          pin: true,
          pinSpacing: true,
          scrub: 0.65,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            scrollProgress = self.progress;
            if (Date.now() < manualLockUntil) return;
            const nextIndex = Math.min(2, Math.floor(self.progress * 3));
            if (nextIndex !== activeIndex) activeIndex = nextIndex;
          },
        });
      }
    }, root);

    return () => context.revert();
  });

  return () => matchMedia.revert();
});
</script>

<section
	id="custom-software"
	class="custom-section"
	data-dark-surface="true"
	bind:this={root}
>
	<span class="custom-watermark" bind:this={watermark} aria-hidden="true">{m.custom_eyebrow()}</span>

	<header class="custom-header layout-grid-inner">
		<h2 class="custom-title" use:revealWords={{ once: true }}>
			{#each splitWords(m.custom_heading()) as word, index (index)}
				<span data-word>{word}{index < splitWords(m.custom_heading()).length - 1 ? ' ' : ''}</span>
			{/each}
		</h2>
		<p class="custom-intro" use:reveal>{m.custom_intro()}</p>
	</header>

	<div class="custom-theater" bind:this={theater}>
		<div class="theater-stage layout-block-inner">
			<div class="reactor-column" aria-hidden="true">
				<div class="reactor-space">
					<canvas
						class="reactor-canvas"
						use:cosmicReactor={{
							shape: activeCategory.shape,
							progress: scrollProgress,
						}}
					></canvas>
				</div>
			</div>

			<div class="acts-column">
				<div class="acts-rail" aria-hidden="true">
					<span class="acts-rail-track"></span>
					<span
						class="acts-rail-beam"
						style={`--beam-progress: ${Math.max(0.16, scrollProgress || (activeIndex + 1) / 3)}`}
					></span>
				</div>

				<div class="acts-deck" role="tablist" aria-label={m.custom_eyebrow()}>
					{#each categories as category, index (category.id)}
						<button
							type="button"
							role="tab"
							aria-selected={activeIndex === index}
							class="act-item"
							class:is-active={activeIndex === index}
							onclick={() => selectAct(index)}
						>
							<span class="act-kicker">{category.label}</span>
							<h3 class="act-title">{category.title}</h3>
							<p class="act-desc">{category.description}</p>
						</button>
					{/each}
				</div>
			</div>
		</div>
	</div>

	<div class="capabilities-index layout-block-inner">
		<div class="lens-bar" role="tablist" aria-label={m.custom_eyebrow()}>
			{#each engagementModes as mode (mode.id)}
				<button
					type="button"
					role="tab"
					aria-selected={engagementMode === mode.id}
					class="lens-tab"
					class:is-active={engagementMode === mode.id}
					onclick={() => selectMode(mode.id)}
				>
					<span>{mode.label}</span>
				</button>
			{/each}
		</div>
		<ol class="discipline-list" use:reveal>
			{#each allCapabilities as item (item.title)}
				{@const matched = engagementMode === 'all' || item.modes.includes(engagementMode)}
				<li class="discipline-row layout-grid-inner" class:is-dimmed={!matched}>
					<span class="discipline-pillar">{item.pillar}</span>
					<span class="discipline-title">{item.title}</span>
					<span class="discipline-desc">{item.description}</span>
				</li>
			{/each}
		</ol>
	</div>

	<div class="journey-strip layout-block-inner">
		<span class="journey-signal-beam" aria-hidden="true"></span>
		<p class="journey-kicker" use:reveal>{m.custom_journey_heading()}</p>
		<div class="journey-row" use:reveal>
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
		padding: calc(var(--layout-column-gap) * 4) 0
			calc(var(--layout-column-gap) * 4);
		background:
			radial-gradient(
				ellipse at 50% 0%,
				color-mix(in srgb, var(--brand-primary) 12%, transparent),
				transparent 56%
			),
			var(--effect-fluid-background);
		color: var(--foreground-inverse);
	}

	.custom-watermark {
		position: absolute;
		z-index: -1;
		top: 1.5%;
		inset-inline-start: -0.04em;
		color: color-mix(in srgb, var(--foreground-inverse) 4.5%, transparent);
		font-size: clamp(6rem, 18vw, 22rem);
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
	:global(html[dir='rtl']) .act-kicker,
	:global(html[dir='rtl']) .act-title,
	:global(html[dir='rtl']) .discipline-pillar,
	:global(html[dir='rtl']) .discipline-title,
	:global(html[dir='rtl']) .journey-kicker,
	:global(html[dir='rtl']) .journey-title {
		letter-spacing: 0;
	}

	.custom-header {
		align-items: end;
		row-gap: calc(var(--layout-column-gap) * 0.9);
		padding-bottom: calc(var(--layout-column-gap) * 2.5);
	}

	.custom-title {
		grid-column: 1 / 10;
		margin: 0;
		font-size: var(--text-display);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-display);
		line-height: var(--leading-display);
		color: var(--foreground-inverse);
	}

	.custom-title [data-word] {
		display: inline-block;
	}

	.custom-intro {
		grid-column: 10 / -1;
		margin: 0;
		padding-top: calc(var(--layout-column-gap) * 0.35);
		color: color-mix(in srgb, var(--foreground-inverse) 72%, transparent);
		font-size: var(--text-body);
		line-height: var(--leading-copy);
	}

	.custom-theater {
		position: relative;
		width: 100%;
		min-height: 82svh;
		display: flex;
		align-items: center;
	}

	.theater-stage {
		display: grid;
		grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.1fr);
		align-items: center;
		gap: calc(var(--layout-column-gap) * 2.4);
		width: 100%;
		padding-block: calc(var(--layout-column-gap) * 2);
	}

	.reactor-column {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 0;
	}

	.reactor-space {
		position: relative;
		width: 100%;
		max-width: clamp(22rem, 38vw, 38rem);
		aspect-ratio: 1;
	}

	.reactor-canvas {
		display: block;
		width: 100%;
		height: 100%;
	}

	.acts-column {
		position: relative;
		display: flex;
		align-items: stretch;
		gap: calc(var(--layout-column-gap) * 1.3);
		min-width: 0;
	}

	.acts-rail {
		position: relative;
		width: 2px;
		flex: 0 0 2px;
		margin-block: 0.4rem;
		overflow: hidden;
		background: color-mix(in srgb, var(--foreground-inverse) 14%, transparent);
	}

	.acts-rail-track {
		display: block;
		width: 100%;
		height: 100%;
	}

	.acts-rail-beam {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			to bottom,
			var(--brand-primary),
			color-mix(in srgb, var(--foreground-inverse) 90%, var(--brand-primary))
		);
		transform-origin: top center;
		transform: scaleY(var(--beam-progress, 0.33));
		transition: transform 0.25s ease-out;
	}

	.acts-deck {
		display: flex;
		flex-direction: column;
		gap: calc(var(--layout-column-gap) * 1.6);
		min-width: 0;
	}

	.act-item {
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--foreground-inverse);
		text-align: start;
		cursor: pointer;
		opacity: 0.28;
		transform: translateY(6px);
		transition:
			opacity 0.5s cubic-bezier(0.22, 1, 0.36, 1),
			transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.act-item:hover {
		opacity: 0.62;
	}

	.act-item.is-active {
		opacity: 1;
		transform: translateY(0);
	}

	.act-item:focus-visible {
		outline: 2px solid var(--brand-primary);
		outline-offset: 8px;
		border-radius: 4px;
	}

	.act-kicker {
		display: block;
		margin: 0 0 0.55rem;
		color: var(--brand-primary);
		font-size: var(--text-meta);
		font-weight: var(--font-weight-semibold);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
		transition: color 0.3s ease;
	}

	.act-item.is-active .act-kicker {
		color: color-mix(in srgb, var(--brand-primary) 72%, var(--foreground-inverse));
	}

	.act-title {
		margin: 0;
		font-size: clamp(1.45rem, 2.25vw, 2.35rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-heading);
		line-height: 1.15;
		color: var(--foreground-inverse);
	}

	.act-desc {
		margin: 0.65rem 0 0;
		max-width: 34rem;
		color: color-mix(in srgb, var(--foreground-inverse) 74%, transparent);
		font-size: var(--text-body);
		line-height: var(--leading-copy);
	}

	.capabilities-index {
		margin-top: calc(var(--layout-column-gap) * 2.5);
	}

	.lens-bar {
		display: flex;
		flex-wrap: wrap;
		gap: calc(var(--layout-column-gap) * 1.4);
		margin-bottom: calc(var(--layout-column-gap) * 1.3);
	}

	.lens-tab {
		position: relative;
		padding: 0 0 0.5rem;
		border: 0;
		background: transparent;
		color: color-mix(in srgb, var(--foreground-inverse) 48%, transparent);
		font-size: var(--text-label);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
		cursor: pointer;
		transition: color 0.3s ease;
	}

	:global(html[dir='rtl']) .lens-tab {
		letter-spacing: 0;
		text-transform: none;
	}

	.lens-tab::after {
		position: absolute;
		inset-inline: 0;
		bottom: 0;
		height: 2px;
		content: "";
		background: var(--brand-primary);
		transform: scaleX(0);
		transform-origin: left center;
		transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
	}

	:global(html[dir='rtl']) .lens-tab::after {
		transform-origin: right center;
	}

	.lens-tab:hover,
	.lens-tab.is-active {
		color: var(--foreground-inverse);
	}

	.lens-tab.is-active::after {
		transform: scaleX(1);
	}

	.lens-tab:focus-visible {
		outline: 2px solid var(--brand-primary);
		outline-offset: 6px;
		border-radius: 3px;
	}

	.discipline-list {
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid color-mix(in srgb, var(--foreground-inverse) 14%, transparent);
	}

	.discipline-row {
		align-items: baseline;
		padding-inline: 0;
		padding-block: calc(var(--layout-column-gap) * 1.1);
		border-bottom: 1px solid color-mix(in srgb, var(--foreground-inverse) 14%, transparent);
		transition:
			opacity 0.4s ease,
			border-color 0.35s ease,
			transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.discipline-row.is-dimmed {
		opacity: 0.24;
	}

	.discipline-row:hover {
		opacity: 1;
		border-bottom-color: color-mix(in srgb, var(--foreground-inverse) 42%, transparent);
	}

	.discipline-pillar {
		grid-column: 1 / 4;
		color: color-mix(in srgb, var(--brand-primary) 72%, var(--foreground-inverse));
		font-size: var(--text-meta);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
	}

	.discipline-title {
		grid-column: 4 / 8;
		font-size: var(--text-label);
		font-weight: var(--font-weight-medium);
		color: var(--foreground-inverse);
	}

	.discipline-desc {
		grid-column: 8 / -1;
		color: color-mix(in srgb, var(--foreground-inverse) 68%, transparent);
		font-size: var(--text-body);
		line-height: var(--leading-copy);
	}

	.journey-strip {
		position: relative;
		overflow: hidden;
		margin-top: calc(var(--layout-column-gap) * 4);
		padding-top: calc(var(--layout-column-gap) * 2.2);
		border-top: 1px solid color-mix(in srgb, var(--foreground-inverse) 14%, transparent);
	}

	.journey-signal-beam {
		position: absolute;
		top: 0;
		inset-inline-start: 0;
		width: 28%;
		height: 2px;
		background: linear-gradient(
			90deg,
			transparent,
			var(--brand-primary),
			var(--foreground-inverse),
			transparent
		);
		animation: journey-beam 5.5s ease-in-out infinite;
	}

	@keyframes journey-beam {
		0% {
			transform: translateX(calc(var(--inline-direction) * -100%));
			opacity: 0;
		}
		20%,
		80% {
			opacity: 0.9;
		}
		100% {
			transform: translateX(calc(var(--inline-direction) * 420%));
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.journey-signal-beam {
			animation: none;
			display: none;
		}
	}

	.journey-kicker {
		margin: 0 0 calc(var(--layout-column-gap) * 1.3);
		color: color-mix(in srgb, var(--foreground-inverse) 62%, transparent);
		font-size: var(--text-meta);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
	}

	.journey-row {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: calc(var(--layout-column-gap) * 1.4);
	}

	.journey-item {
		padding-top: 1rem;
		border-top: 1px solid color-mix(in srgb, var(--foreground-inverse) 20%, transparent);
	}

	.journey-title {
		margin: 0;
		font-size: var(--text-lead);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-heading);
		color: var(--foreground-inverse);
	}

	.journey-desc {
		margin: 0.45rem 0 0;
		color: color-mix(in srgb, var(--foreground-inverse) 70%, transparent);
		font-size: var(--text-body);
		line-height: var(--leading-copy);
	}

	.custom-cta-wrap {
		display: flex;
		justify-content: center;
		margin-top: calc(var(--layout-column-gap) * 3.2);
	}

	.custom-cta-wrap :global(.btn-posnawr) {
		--black: var(--effect-fluid-background);
		border-color: var(--foreground-inverse);
		background-color: var(--foreground-inverse);
		color: var(--effect-fluid-background);
	}

	.custom-cta-wrap :global(.btn-posnawr:hover),
	.custom-cta-wrap :global(.btn-posnawr:focus-visible) {
		border-color: var(--brand-primary);
		background-color: var(--foreground-inverse);
		color: var(--brand-foreground);
	}

	@media (max-width: 899px) {
		.custom-title,
		.custom-intro,
		.discipline-pillar,
		.discipline-title,
		.discipline-desc {
			grid-column: 1 / -1;
		}

		.custom-theater {
			min-height: auto;
		}

		.theater-stage {
			grid-template-columns: minmax(0, 1fr);
			gap: calc(var(--layout-column-gap) * 1.5);
		}

		.reactor-space {
			max-width: 19rem;
		}

		.acts-rail {
			display: none;
		}

		.act-item {
			opacity: 1;
			transform: none;
		}

		.discipline-row {
			row-gap: 0.35rem;
		}

		.journey-row {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 560px) {
		.journey-row {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
