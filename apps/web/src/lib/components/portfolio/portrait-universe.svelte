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
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.cssText =
      "position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none";
    host.append(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 7.0);

    const ambient = new THREE.AmbientLight(0xffffff, 1.45);
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
    keyLight.position.set(-4, 5, 6);
    const accentLight = new THREE.PointLight(0x4b74ff, 34, 16);
    accentLight.position.set(3.4, -1.6, 3.2);
    const horizonLight = new THREE.PointLight(0xffffff, 22, 14);
    horizonLight.position.set(-2.8, 2.6, -2.0);
    scene.add(ambient, keyLight, accentLight, horizonLight);

    const systemGroup = new THREE.Group();
    scene.add(systemGroup);

    // Core refractive glass planetoid
    const coreGeometry = new THREE.SphereGeometry(0.92, 48, 36);
    const coreMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xe6e8f0,
      metalness: 0.15,
      roughness: 0.08,
      transmission: 0.78,
      thickness: 2.6,
      ior: 1.5,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    });
    const coreMesh = new THREE.Mesh(coreGeometry, coreMaterial);
    systemGroup.add(coreMesh);

    // Inner counter-rotating geodesic lattice
    const latticeGeometry = new THREE.IcosahedronGeometry(1.18, 1);
    const latticeMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
    });
    const latticeMesh = new THREE.Mesh(latticeGeometry, latticeMaterial);
    systemGroup.add(latticeMesh);

    // Outer subtle equatorial halo band
    const equatorGeo = new THREE.TorusGeometry(1.42, 0.012, 10, 120);
    const equatorMat = new THREE.MeshStandardMaterial({
      color: 0x4b74ff,
      emissive: 0x2f5bea,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.85,
    });
    const equatorMesh = new THREE.Mesh(equatorGeo, equatorMat);
    equatorMesh.rotation.set(1.32, 0.18, 0);
    systemGroup.add(equatorMesh);

    // Precessing gyroscopic orbits with specular moons
    const ringConfigs = [
      { radius: 1.85, tiltX: 1.18, tiltY: 0.25, speed: 0.28, satSize: 0.085 },
      { radius: 2.34, tiltX: -0.92, tiltY: 0.55, speed: -0.21, satSize: 0.07 },
      { radius: 2.86, tiltX: 0.65, tiltY: -0.78, speed: 0.15, satSize: 0.065 },
      { radius: 3.35, tiltX: -0.45, tiltY: -1.1, speed: -0.1, satSize: 0.05 },
    ];
    const satelliteGeometry = new THREE.SphereGeometry(1, 18, 14);
    const satelliteMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.2,
      metalness: 0.72,
    });
    const cobaltMoonMaterial = new THREE.MeshStandardMaterial({
      color: 0x6b90ff,
      emissive: 0x2f5bea,
      emissiveIntensity: 0.85,
      roughness: 0.14,
      metalness: 0.55,
    });
    const equatorMoonA = new THREE.Mesh(satelliteGeometry, cobaltMoonMaterial);
    equatorMoonA.scale.setScalar(0.11);
    equatorMoonA.position.set(1.42, 0, 0);
    const equatorMoonB = new THREE.Mesh(satelliteGeometry, satelliteMaterial);
    equatorMoonB.scale.setScalar(0.085);
    equatorMoonB.position.set(-1.42, 0, 0);
    equatorMesh.add(equatorMoonA, equatorMoonB);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.26,
    });

    const ringNodes: {
      group: InstanceType<typeof THREE.Group>;
      speed: number;
      tiltX: number;
      geo: InstanceType<typeof THREE.TorusGeometry>;
    }[] = [];

    for (const cfg of ringConfigs) {
      const ringGroup = new THREE.Group();
      ringGroup.rotation.set(cfg.tiltX, cfg.tiltY, 0);
      const torusGeo = new THREE.TorusGeometry(cfg.radius, 0.0085, 8, 112);
      const torus = new THREE.Mesh(torusGeo, ringMaterial);

      const satA = new THREE.Mesh(satelliteGeometry, satelliteMaterial);
      satA.scale.setScalar(cfg.satSize);
      satA.position.set(cfg.radius, 0, 0);

      const satB = new THREE.Mesh(satelliteGeometry, satelliteMaterial);
      satB.scale.setScalar(cfg.satSize * 0.75);
      satB.position.set(-cfg.radius, 0, 0);

      ringGroup.add(torus, satA, satB);
      systemGroup.add(ringGroup);
      ringNodes.push({
        group: ringGroup,
        speed: cfg.speed,
        tiltX: cfg.tiltX,
        geo: torusGeo,
      });
    }

    // Helical cosmic stardust field
    const dustCount = mobileLayout ? 600 : 1200;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      const theta = ((i * 137.508) % 360) * (Math.PI / 180);
      const r = 1.2 + (((i * 29.7) % 100) / 100) * 4.4;
      const y = ((((i * 53.3) % 100) / 100) - 0.5) * 3.0;
      dustPositions[i * 3] = Math.cos(theta) * r;
      dustPositions[i * 3 + 1] = y + Math.sin(theta * 2) * 0.24;
      dustPositions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(dustPositions, 3),
    );
    const dustMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.024,
      transparent: true,
      opacity: 0.56,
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

      systemGroup.rotation.y = Math.sin(elapsed * 0.14) * 0.16;
      latticeMesh.rotation.y = elapsed * 0.18;
      latticeMesh.rotation.x = Math.sin(elapsed * 0.24) * 0.22;
      equatorMesh.rotation.z = -elapsed * 0.35;
      dustPoints.rotation.y = -elapsed * 0.065;

      for (const ring of ringNodes) {
        ring.group.rotation.z = elapsed * ring.speed;
        ring.group.rotation.x = ring.tiltX + Math.sin(elapsed * 0.3) * 0.08;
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
      equatorGeo.dispose();
      equatorMat.dispose();
      satelliteGeometry.dispose();
      satelliteMaterial.dispose();
      cobaltMoonMaterial.dispose();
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
		<circle cx="320" cy="180" r="145" />
		<circle cx="320" cy="180" r="98" />
		<circle cx="320" cy="180" r="48" />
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
		opacity: 0.24;
	}

	.universe-fallback circle {
		fill: none;
		stroke: var(--brand-foreground);
		stroke-width: 1;
	}
</style>
