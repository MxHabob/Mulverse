<script lang="ts">
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import { prefersReducedMotion } from '@mulverse/ui';
	import { readCssColor } from '../../graphics/read-css-color';

	let { progress = 0 }: { progress?: number } = $props();
	let host: HTMLDivElement;

	onMount(() => {
		if (prefersReducedMotion()) return;

		let renderer: THREE.WebGLRenderer;
		try {
			renderer = new THREE.WebGLRenderer({
				alpha: true,
				antialias: true,
				powerPreference: 'low-power'
			});
		} catch (error) {
			console.error('[AboutHeroScene] WebGL is unavailable; the gradient hero remains visible.', error);
			return;
		}

		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
		renderer.setClearColor(0x000000, 0);
		renderer.outputColorSpace = THREE.SRGBColorSpace;
		renderer.toneMapping = THREE.ACESFilmicToneMapping;
		renderer.toneMappingExposure = 1.12;
		host.append(renderer.domElement);

		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
		camera.position.set(0, 0, 6);

		const foregroundRgb = readCssColor('--foreground-inverse');
		const accentRgb = readCssColor('--effect-mesh-accent-2');
		const foreground = new THREE.Color(foregroundRgb.x, foregroundRgb.y, foregroundRgb.z);
		const accent = new THREE.Color(accentRgb.x, accentRgb.y, accentRgb.z);
		scene.add(new THREE.AmbientLight(0xffffff, 1.05));

		const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
		keyLight.position.set(-3, 4, 5);
		scene.add(keyLight);

		const rimLight = new THREE.PointLight(accent, 18, 12);
		rimLight.position.set(3, -1, 2);
		scene.add(rimLight);

		const horizonLight = new THREE.PointLight(foreground, 34, 14, 1.8);
		horizonLight.position.set(0.2, 2.5, -2.2);
		scene.add(horizonLight);

		const dustCloud = new THREE.Group();
		const plume = new THREE.Group();
		const flow = new THREE.Group();
		dustCloud.add(plume, flow);
		scene.add(dustCloud);

		const terrainGeometry = new THREE.PlaneGeometry(18, 12, 56, 36);
		const terrainPositions = terrainGeometry.attributes.position;
		for (let index = 0; index < terrainPositions.count; index += 1) {
			const x = terrainPositions.getX(index);
			const depth = terrainPositions.getY(index);
			const rollingField =
				Math.sin(x * 0.48 + Math.cos(depth * 0.34)) * 0.08 +
				Math.cos(depth * 0.82 - x * 0.16) * 0.06;
			const distantRidge =
				Math.exp(-((x + 2.2) ** 2 * 0.055 + (depth - 1.8) ** 2 * 0.12)) * 0.5 +
				Math.exp(-((x - 3.1) ** 2 * 0.045 + (depth - 2.4) ** 2 * 0.1)) * 0.7;
			terrainPositions.setZ(index, rollingField + distantRidge);
		}
		terrainGeometry.computeVertexNormals();

		const terrainMaterial = new THREE.MeshStandardMaterial({
			color: 0x17181c,
			metalness: 0.24,
			roughness: 0.92,
			transparent: true,
			opacity: 0.025,
			depthWrite: false,
			side: THREE.DoubleSide
		});
		const terrain = new THREE.Mesh(terrainGeometry, terrainMaterial);
		terrain.rotation.x = -Math.PI / 2;
		terrain.position.set(0, -1.35, -1.65);
		terrain.scale.setScalar(0.82);
		scene.add(terrain);

		const particleCount = 3600;
		const particlePositions = new Float32Array(particleCount * 3);
		const random = (index: number, salt: number): number => {
			const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
			return value - Math.floor(value);
		};
		for (let index = 0; index < particleCount; index += 1) {
			const height = (random(index, 1) - 0.5) * 5.8;
			const spread = 0.12 + Math.exp(-(height * height) * 0.085) * 0.95;
			const angle = random(index, 2) * Math.PI * 2;
			const radius = Math.sqrt(random(index, 3)) * spread;
			particlePositions[index * 3] =
				Math.sin(height * 1.1) * 0.52 + Math.cos(angle) * radius;
			particlePositions[index * 3 + 1] = height + Math.sin(angle * 1.3) * radius * 0.35;
			particlePositions[index * 3 + 2] =
				Math.cos(height * 0.65) * 0.32 + Math.sin(angle) * radius * 0.72 - 0.8;
		}

		const particleGeometry = new THREE.BufferGeometry();
		particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
		const particleMaterial = new THREE.PointsMaterial({
			color: foreground,
			size: 0.022,
			sizeAttenuation: true,
			transparent: true,
			opacity: 0.46,
			depthWrite: false,
			blending: THREE.AdditiveBlending
		});
		const particles = new THREE.Points(particleGeometry, particleMaterial);
		plume.add(particles);

		const hazeMaterial = new THREE.PointsMaterial({
			color: accent,
			size: 0.075,
			sizeAttenuation: true,
			transparent: true,
			opacity: 0.055,
			depthWrite: false,
			blending: THREE.AdditiveBlending
		});
		plume.add(new THREE.Points(particleGeometry, hazeMaterial));

		const flowCount = 2200;
		const flowPositions = new Float32Array(flowCount * 3);
		for (let index = 0; index < flowCount; index += 1) {
			const t = random(index, 4);
			const phase = (index % 4) * Math.PI * 0.5;
			const spread = 0.08 + Math.sin(t * Math.PI) * 0.34;
			const angle = random(index, 5) * Math.PI * 2;
			const radius = (random(index, 6) - 0.5) * spread;
			flowPositions[index * 3] = (t - 0.5) * 10.5 + Math.sin(t * 8 + phase) * 0.16;
			flowPositions[index * 3 + 1] =
				Math.sin(t * Math.PI * 2.4 + phase) * 0.52 + Math.cos(angle) * radius;
			flowPositions[index * 3 + 2] =
				-0.8 + Math.cos(t * Math.PI * 2 + phase) * 0.48 + Math.sin(angle) * spread;
		}

		const flowGeometry = new THREE.BufferGeometry();
		flowGeometry.setAttribute('position', new THREE.BufferAttribute(flowPositions, 3));
		const flowMaterial = new THREE.PointsMaterial({
			color: foreground,
			size: 0.019,
			sizeAttenuation: true,
			transparent: true,
			opacity: 0.24,
			depthWrite: false,
			blending: THREE.AdditiveBlending
		});
		flow.add(new THREE.Points(flowGeometry, flowMaterial));

		const sparkleCount = 180;
		const sparklePositions = new Float32Array(sparkleCount * 3);
		for (let index = 0; index < sparkleCount; index += 1) {
			const particleIndex = Math.floor((index / sparkleCount) * particleCount);
			sparklePositions[index * 3] = particlePositions[particleIndex * 3] ?? 0;
			sparklePositions[index * 3 + 1] = particlePositions[particleIndex * 3 + 1] ?? 0;
			sparklePositions[index * 3 + 2] = particlePositions[particleIndex * 3 + 2] ?? 0;
		}
		const sparkleGeometry = new THREE.BufferGeometry();
		sparkleGeometry.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));
		const sparkleMaterial = new THREE.PointsMaterial({
			color: foreground,
			size: 0.046,
			sizeAttenuation: true,
			transparent: true,
			opacity: 0.68,
			depthWrite: false,
			blending: THREE.AdditiveBlending
		});
		plume.add(new THREE.Points(sparkleGeometry, sparkleMaterial));

		const targetRotation = new THREE.Vector2();
		const interactionArea = host.closest<HTMLElement>('.about-experience') ?? host;
		let visible = false;
		let frame = 0;
		let disposed = false;

		const render = (now: number): void => {
			frame = 0;
			if (disposed || !visible || document.hidden) return;

			const environmentProgress = THREE.MathUtils.smoothstep(progress, 0.1, 0.76);
			const lightReveal = 0.1 + environmentProgress * 0.9;
			camera.position.z = 6 + environmentProgress * 2.4;
			terrainMaterial.opacity = 0.025 + environmentProgress * 0.48;
			terrain.scale.setScalar(0.82 + environmentProgress * 0.23);
			dustCloud.scale.set(1 + environmentProgress * 0.14, 1, 1 + environmentProgress * 0.1);
			dustCloud.position.y = Math.sin(now * 0.00018) * 0.055 - environmentProgress * 0.1;
			particleMaterial.opacity = 0.44 + environmentProgress * 0.13;
			hazeMaterial.opacity = 0.045 + environmentProgress * 0.045;
			flowMaterial.opacity = 0.2 + environmentProgress * 0.15;
			sparkleMaterial.opacity = 0.58 + Math.sin(now * 0.0011) * 0.08;
			horizonLight.intensity = 8 + lightReveal * 26;
			horizonLight.position.x = 0.2 + targetRotation.x * 0.65;

			dustCloud.rotation.x += (targetRotation.y * 0.52 - dustCloud.rotation.x) * 0.035;
			dustCloud.rotation.y += (targetRotation.x * 0.62 - dustCloud.rotation.y) * 0.035 + 0.0007;
			dustCloud.rotation.z += (targetRotation.x * -0.035 - dustCloud.rotation.z) * 0.025;
			plume.rotation.y += 0.00055;
			flow.rotation.x += (targetRotation.y * 0.045 - flow.rotation.x) * 0.025;
			flow.rotation.y += (0.04 + targetRotation.x * 0.08 - flow.rotation.y) * 0.025;
			terrain.rotation.y += (targetRotation.x * 0.035 - terrain.rotation.y) * 0.025;
			terrain.rotation.z += (targetRotation.y * -0.025 - terrain.rotation.z) * 0.025;
			renderer.render(scene, camera);
			frame = window.requestAnimationFrame(render);
		};
		const startRendering = (): void => {
			if (visible && !document.hidden && !frame) frame = window.requestAnimationFrame(render);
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
		resizeObserver.observe(host);

		const intersectionObserver = new IntersectionObserver(([entry]) => {
			visible = Boolean(entry?.isIntersecting);
			if (visible) startRendering();
			else if (frame) {
				window.cancelAnimationFrame(frame);
				frame = 0;
			}
		});
		intersectionObserver.observe(host);

		const onPointerMove = (event: PointerEvent): void => {
			const bounds = interactionArea.getBoundingClientRect();
			const insideHero =
				event.clientX >= bounds.left &&
				event.clientX <= bounds.right &&
				event.clientY >= bounds.top &&
				event.clientY <= bounds.bottom;
			if (!insideHero) return;
			targetRotation.set(
				((event.clientX - bounds.left) / bounds.width - 0.5) * 0.7,
				((event.clientY - bounds.top) / bounds.height - 0.5) * 0.45
			);
			startRendering();
		};
		const onPointerLeave = (): void => {
			targetRotation.set(0, 0);
		};
		const onVisibilityChange = (): void => {
			if (document.hidden && frame) {
				window.cancelAnimationFrame(frame);
				frame = 0;
			} else {
				startRendering();
			}
		};

		window.addEventListener('pointermove', onPointerMove, { passive: true });
		interactionArea.addEventListener('pointerleave', onPointerLeave, { passive: true });
		document.addEventListener('visibilitychange', onVisibilityChange);

		return () => {
			disposed = true;
			if (frame) window.cancelAnimationFrame(frame);
			window.removeEventListener('pointermove', onPointerMove);
			interactionArea.removeEventListener('pointerleave', onPointerLeave);
			document.removeEventListener('visibilitychange', onVisibilityChange);
			resizeObserver.disconnect();
			intersectionObserver.disconnect();
			terrainGeometry.dispose();
			terrainMaterial.dispose();
			particleGeometry.dispose();
			flowGeometry.dispose();
			sparkleGeometry.dispose();
			particleMaterial.dispose();
			hazeMaterial.dispose();
			flowMaterial.dispose();
			sparkleMaterial.dispose();
			renderer.dispose();
			renderer.domElement.remove();
		};
	});
</script>

<div class="about-hero-scene" bind:this={host} aria-hidden="true"></div>

<style>
	.about-hero-scene {
		position: absolute;
		z-index: 0;
		inset: 0;
		overflow: hidden;
		pointer-events: none;
	}

	.about-hero-scene :global(canvas) {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
