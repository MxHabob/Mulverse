<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";

let host: HTMLDivElement;

onMount(() => {
  if (prefersReducedMotion()) return;

  let disposed = false;
  let cleanup = (): void => {};

  const init = async (): Promise<void> => {
    const THREE = await import("three");
    if (disposed) return;

    const mobileLayout = window.matchMedia("(max-width: 811px)").matches;
    let renderer: InstanceType<typeof THREE.WebGLRenderer>;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !mobileLayout,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, mobileLayout ? 1 : 1.5),
    );
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.cssText =
      "position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none";
    host.append(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 7.2);

    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
    keyLight.position.set(-4, 5, 6);
    const accentLight = new THREE.PointLight(0x4b74ff, 22, 14);
    accentLight.position.set(3.2, -1.8, 3.2);
    scene.add(ambient, keyLight, accentLight);

    const systemGroup = new THREE.Group();
    scene.add(systemGroup);

    // Core refractive sphere
    const coreGeometry = new THREE.SphereGeometry(0.95, 48, 36);
    const coreMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xd9dce6,
      metalness: 0.12,
      roughness: 0.12,
      transmission: 0.72,
      thickness: 2.2,
      ior: 1.45,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });
    const coreMesh = new THREE.Mesh(coreGeometry, coreMaterial);
    systemGroup.add(coreMesh);

    // Inner wire lattice
    const latticeGeometry = new THREE.IcosahedronGeometry(1.16, 1);
    const latticeMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });
    const latticeMesh = new THREE.Mesh(latticeGeometry, latticeMaterial);
    systemGroup.add(latticeMesh);

    // Harmonic orbital rings with small orbiting satellite spheres
    const ringConfigs = [
      { radius: 1.85, tiltX: 1.18, tiltY: 0.25, speed: 0.22 },
      { radius: 2.38, tiltX: -0.92, tiltY: 0.55, speed: -0.16 },
      { radius: 2.95, tiltX: 0.65, tiltY: -0.78, speed: 0.11 },
    ];
    const satelliteGeometry = new THREE.SphereGeometry(0.085, 16, 12);
    const satelliteMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.65,
    });
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
    });

    const ringNodes: {
      group: InstanceType<typeof THREE.Group>;
      speed: number;
      geo: InstanceType<typeof THREE.TorusGeometry>;
    }[] = [];

    for (const cfg of ringConfigs) {
      const ringGroup = new THREE.Group();
      ringGroup.rotation.set(cfg.tiltX, cfg.tiltY, 0);
      const torusGeo = new THREE.TorusGeometry(cfg.radius, 0.008, 8, 96);
      const torus = new THREE.Mesh(torusGeo, ringMaterial);
      const satA = new THREE.Mesh(satelliteGeometry, satelliteMaterial);
      satA.position.set(cfg.radius, 0, 0);
      const satB = new THREE.Mesh(satelliteGeometry, satelliteMaterial);
      satB.position.set(-cfg.radius, 0, 0);
      ringGroup.add(torus, satA, satB);
      systemGroup.add(ringGroup);
      ringNodes.push({ group: ringGroup, speed: cfg.speed, geo: torusGeo });
    }

    // Cosmic particle dust field
    const dustCount = mobileLayout ? 420 : 880;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      const theta = ((i * 137.5) % 360) * (Math.PI / 180);
      const r = 1.3 + (((i * 29.7) % 100) / 100) * 3.8;
      const y = ((((i * 53.3) % 100) / 100) - 0.5) * 2.4;
      dustPositions[i * 3] = Math.cos(theta) * r;
      dustPositions[i * 3 + 1] = y;
      dustPositions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(dustPositions, 3),
    );
    const dustMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.022,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeometry, dustMaterial);
    systemGroup.add(dustPoints);

    let frame = 0;
    let inView = false;
    const startTime = performance.now();

    const resize = (): void => {
      if (disposed) return;
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.render(scene, camera);
    };

    const render = (now: number): void => {
      frame = 0;
      if (disposed || !inView || document.hidden) return;
      const elapsed = (now - startTime) * 0.001;

      latticeMesh.rotation.y = elapsed * 0.14;
      latticeMesh.rotation.x = Math.sin(elapsed * 0.2) * 0.18;
      dustPoints.rotation.y = -elapsed * 0.05;
      for (const ring of ringNodes) {
        ring.group.rotation.z = elapsed * ring.speed;
      }

      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };

    const start = (): void => {
      if (!disposed && inView && !document.hidden && !frame) {
        frame = requestAnimationFrame(render);
      }
    };

    const onVisibility = (): void => {
      if (document.hidden && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        start();
      }
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      inView = Boolean(entry?.isIntersecting);
      if (inView) start();
      else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    intersectionObserver.observe(host);
    document.addEventListener("visibilitychange", onVisibility);
    resize();

    cleanup = () => {
      if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      coreGeometry.dispose();
      coreMaterial.dispose();
      latticeGeometry.dispose();
      latticeMaterial.dispose();
      satelliteGeometry.dispose();
      satelliteMaterial.dispose();
      ringMaterial.dispose();
      for (const ring of ringNodes) ring.geo.dispose();
      dustGeometry.dispose();
      dustMaterial.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  };

  void init();

  return () => {
    disposed = true;
    cleanup();
  };
});
</script>

<div class="portrait-universe" bind:this={host} aria-hidden="true">
	<svg class="universe-fallback" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice">
		<circle cx="320" cy="180" r="140" />
		<circle cx="320" cy="180" r="95" />
		<circle cx="320" cy="180" r="46" />
	</svg>
</div>

<style>
	.portrait-universe {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	.universe-fallback {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0.22;
	}

	.universe-fallback circle {
		fill: none;
		stroke: var(--brand-foreground);
		stroke-width: 1;
	}
</style>
