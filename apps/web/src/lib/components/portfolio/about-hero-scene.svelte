<script lang="ts">
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import { prefersReducedMotion } from '@mulverse/ui';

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
		let visible = false;
		let frame = 0;
		let disposed = false;

		const render = (): void => {
			frame = 0;
			if (disposed || !visible || document.hidden) return;

			if (!reducedMotion) {
				object.rotation.x += (targetRotation.y - object.rotation.x) * 0.035;
				object.rotation.y += (targetRotation.x - object.rotation.y) * 0.035 + 0.0015;
				object.rotation.z += (0 - object.rotation.z) * 0.025;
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
			const bounds = host.getBoundingClientRect();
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
		const hero = host.parentElement;
		const onVisibilityChange = (): void => {
			if (document.hidden && frame) {
				window.cancelAnimationFrame(frame);
				frame = 0;
			} else {
				startRendering();
			}
		};

		window.addEventListener('pointermove', onPointerMove, { passive: true });
		hero?.addEventListener('pointerleave', onPointerLeave, { passive: true });
		document.addEventListener('visibilitychange', onVisibilityChange);

		return () => {
			disposed = true;
			if (frame) window.cancelAnimationFrame(frame);
			window.removeEventListener('pointermove', onPointerMove);
			hero?.removeEventListener('pointerleave', onPointerLeave);
			document.removeEventListener('visibilitychange', onVisibilityChange);
			resizeObserver.disconnect();
			intersectionObserver.disconnect();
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
