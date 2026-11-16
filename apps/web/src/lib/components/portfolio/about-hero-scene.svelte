<script lang="ts">
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import { prefersReducedMotion } from '@mulverse/ui';

	let { progress = 0 }: { progress?: number } = $props();
	let host: HTMLDivElement;

	onMount(() => {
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
		host.append(renderer.domElement);

		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
		camera.position.set(0, 0, 6);

		const root = document.documentElement;
		const styles = getComputedStyle(root);
		const foreground = new THREE.Color(styles.getPropertyValue('--portfolio-white').trim());
		const accent = new THREE.Color(styles.getPropertyValue('--portfolio-mesh-accent-2').trim());
		scene.add(new THREE.AmbientLight(0xffffff, 1.35));

		const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
		keyLight.position.set(-3, 4, 5);
		scene.add(keyLight);

		const rimLight = new THREE.PointLight(accent, 24, 12);
		rimLight.position.set(3, -1, 3);
		scene.add(rimLight);

		const object = new THREE.Group();
		scene.add(object);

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
		const terrainWireMaterial = new THREE.MeshBasicMaterial({
			color: accent,
			wireframe: true,
			transparent: true,
			opacity: 0.015,
			depthWrite: false,
			polygonOffset: true,
			polygonOffsetFactor: -1,
			polygonOffsetUnits: -1
		});
		const terrain = new THREE.Group();
		const terrainSurface = new THREE.Mesh(terrainGeometry, terrainMaterial);
		const terrainLines = new THREE.Mesh(terrainGeometry, terrainWireMaterial);
		terrain.add(terrainSurface, terrainLines);
		terrain.rotation.x = -Math.PI / 2;
		terrain.position.set(0, -1.35, -1.65);
		terrain.scale.setScalar(0.82);
		scene.add(terrain);

		const geometry = new THREE.IcosahedronGeometry(1.1, 3);
		const material = new THREE.MeshPhysicalMaterial({
			color: foreground,
			metalness: 0.54,
			roughness: 0.22,
			clearcoat: 1,
			clearcoatRoughness: 0.16
		});
		const core = new THREE.Mesh(geometry, material);
		object.add(core);

		const wireGeometry = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.34, 1));
		const wireMaterial = new THREE.LineBasicMaterial({
			color: accent,
			transparent: true,
			opacity: 0.34
		});
		const wireframe = new THREE.LineSegments(wireGeometry, wireMaterial);
		object.add(wireframe);

		const orbitMaterial = new THREE.MeshBasicMaterial({
			color: foreground,
			transparent: true,
			opacity: 0.2
		});
		const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.008, 8, 180), orbitMaterial);
		orbit.rotation.set(0.9, 0.35, -0.25);
		object.add(orbit);

		const particleCount = 1100;
		const particlePositions = new Float32Array(particleCount * 3);
		for (let index = 0; index < particleCount; index += 1) {
			const y = 1 - (index / (particleCount - 1)) * 2;
			const radius = Math.sqrt(1 - y * y);
			const angle = Math.PI * (3 - Math.sqrt(5)) * index;
			const shell = 1.85 + ((index * 37) % 100) / 100 * 0.8;
			particlePositions[index * 3] = Math.cos(angle) * radius * shell;
			particlePositions[index * 3 + 1] = y * shell;
			particlePositions[index * 3 + 2] = Math.sin(angle) * radius * shell;
		}

		const particleGeometry = new THREE.BufferGeometry();
		particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
		const particleMaterial = new THREE.PointsMaterial({
			color: foreground,
			size: 0.018,
			sizeAttenuation: true,
			transparent: true,
			opacity: 0.64,
			depthWrite: false
		});
		const particles = new THREE.Points(particleGeometry, particleMaterial);
		object.add(particles);

		const reducedMotion = prefersReducedMotion();
		const targetRotation = new THREE.Vector2();
		const interactionArea = host.closest<HTMLElement>('.about-experience') ?? host;
		let visible = false;
		let frame = 0;
		let disposed = false;

		const render = (): void => {
			frame = 0;
			if (disposed || !visible || document.hidden) return;

			const environmentProgress = THREE.MathUtils.smoothstep(progress, 0.22, 0.8);
			terrainMaterial.opacity = 0.025 + environmentProgress * 0.48;
			terrainWireMaterial.opacity = 0.015 + environmentProgress * 0.2;
			terrain.scale.setScalar(0.82 + environmentProgress * 0.23);
			object.scale.setScalar(1 - environmentProgress * 0.58);
			object.position.y = -environmentProgress * 0.3;
			orbitMaterial.opacity = 0.2 - environmentProgress * 0.12;
			particleMaterial.opacity = 0.64 - environmentProgress * 0.2;

			if (!reducedMotion) {
				object.rotation.x += (targetRotation.y - object.rotation.x) * 0.035;
				object.rotation.y += (targetRotation.x - object.rotation.y) * 0.035 + 0.0015;
				object.rotation.z += (0 - object.rotation.z) * 0.025;
				terrain.rotation.y += (targetRotation.x * 0.035 - terrain.rotation.y) * 0.025;
				terrain.rotation.z += (targetRotation.y * -0.025 - terrain.rotation.z) * 0.025;
			}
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
			terrainWireMaterial.dispose();
			geometry.dispose();
			wireGeometry.dispose();
			particleGeometry.dispose();
			material.dispose();
			wireMaterial.dispose();
			orbit.geometry.dispose();
			orbitMaterial.dispose();
			particleMaterial.dispose();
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
