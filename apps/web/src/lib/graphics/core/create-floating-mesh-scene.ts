import {
	Color,
	DynamicDrawUsage,
	EquirectangularReflectionMapping,
	InstancedMesh,
	Matrix4,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	PerspectiveCamera,
	PMREMGenerator,
	Quaternion,
	Scene,
	SphereGeometry,
	Vector3,
	WebGLRenderer
} from 'three';
import type { WebGLRenderTarget } from 'three';
import type * as RapierTypes from '@dimforge/rapier3d-compat';
import referenceEnvironmentUrl from '#lib/assets/studio_small_09_1k.hdr?url';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

type RapierModule = typeof import('@dimforge/rapier3d-compat');

let rapierInitialization: Promise<RapierModule> | undefined;

function initializeRapier(): Promise<RapierModule> {
	if (rapierInitialization) return rapierInitialization;

	const initialization = import('@dimforge/rapier3d-compat')
		.then(async (rapier) => {
			await rapier.init();
			return rapier;
		})
		.catch((error: unknown) => {
			rapierInitialization = undefined;
			throw error;
		});
	rapierInitialization = initialization;
	return initialization;
}

type FloatingBall = {
	position: Vector3;
	offset: Vector3;
	factor: number;
	radius: number;
	color: Color;
	body?: RapierTypes.RigidBody;
};

function createBalls(
	count: number,
	transparentCount: number,
	dark: Color,
	firstAccent: Color,
	mobile: boolean
): FloatingBall[] {
	const fixedDarkCount = mobile ? 4 : 7;
	const spread = (range: number): number => (Math.random() - 0.5) * range;
	return Array.from({ length: count }, (_, index) => ({
		position: new Vector3(spread(mobile ? 10 : 20), spread(10), spread(20)),
		offset: new Vector3(spread(mobile ? 14 : 40), spread(10), spread(10)),
		factor: 20 + Math.floor(Math.random() * 81),
		radius: mobile ? 0.8 : 1,
		color:
			index < fixedDarkCount || index >= count - transparentCount
				? dark.clone()
				: firstAccent.clone()
	}));
}

function setInstance(
	mesh: InstancedMesh,
	index: number,
	ball: FloatingBall,
	quaternion: Quaternion,
	matrix: Matrix4
): void {
	matrix.compose(ball.position, quaternion, new Vector3(ball.radius, ball.radius, ball.radius));
	mesh.setMatrixAt(index, matrix);
}

export function createFloatingMeshScene(host: HTMLElement, mobile: boolean): () => void {
	const renderer = new WebGLRenderer({
		alpha: true,
		antialias: true,
		powerPreference: 'high-performance'
	});
	renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
	renderer.setClearColor(0x000000, 0);
	renderer.domElement.setAttribute('aria-hidden', 'true');
	renderer.domElement.style.cssText =
		'position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none';
	host.append(renderer.domElement);

	const scene = new Scene();
	const camera = new PerspectiveCamera(20, 1, 0.1, 100);
	camera.position.set(0, 0, 20);

	const count = mobile ? 12 : 18;
	const transparentCount = mobile ? 3 : 5;
	const accents: [Color, Color] = [
		new Color('#FF1493'),
		new Color('#DC143C')
	];
	const dark = new Color('#1A1A1A');
	const fixedDarkCount = mobile ? 4 : 7;
	const balls = createBalls(count, transparentCount, dark, accents[0], mobile);
	const normalCount = count - transparentCount;
	const geometry = new SphereGeometry(1, 32, 16);
	const normalMesh = new InstancedMesh(
		geometry,
		new MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 }),
		normalCount
	);
	const glassMesh = new InstancedMesh(
		geometry,
		new MeshPhysicalMaterial({
			metalness: 0.08,
			roughness: 0,
			transmission: 1,
			thickness: 4,
			ior: 1.5,
			clearcoat: 1,
			clearcoatRoughness: 0,
			attenuationDistance: 0.5,
			envMapIntensity: 1.3
		}),
		transparentCount
	);
	normalMesh.instanceMatrix.setUsage(DynamicDrawUsage);
	glassMesh.instanceMatrix.setUsage(DynamicDrawUsage);
	for (let index = 0; index < count; index += 1) {
		const ball = balls[index];
		if (index < normalCount) {
			normalMesh.setColorAt(index, ball.color);
		}
		setInstance(index < normalCount ? normalMesh : glassMesh, index < normalCount ? index : index - normalCount, ball, new Quaternion(), new Matrix4());
	}
	normalMesh.instanceColor?.setUsage(DynamicDrawUsage);
	scene.add(normalMesh, glassMesh);

	const matrix = new Matrix4();
	const rotation = new Quaternion();
	const scale = new Vector3();
	const target = new Vector3();
	const direction = new Vector3();
	const fixedStep = 1 / 60;
	let frame = 0;
	let startTime = 0;
	let lastTime = 0;
	let accumulator = 0;
	let visible = true;
	let disposed = false;
	let intersection: IntersectionObserver | undefined;
	let physicsWorld: RapierTypes.World | undefined;
	let environment: WebGLRenderTarget | undefined;

	const resize = (): void => {
		const { width, height } = host.getBoundingClientRect();
		if (!width || !height || disposed) return;
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
		renderer.setSize(width, height, false);
	};

	const render = (now: number): void => {
		frame = 0;
		const world = physicsWorld;
		if (disposed || document.hidden || !visible || !world) return;
		const delta = Math.min((now - lastTime) / 1000, 0.04);
		lastTime = now;
		accumulator += delta;
		const elapsed = Math.max(0, (now - startTime) * 0.001);
		const accentIndex = Math.floor(elapsed / 5) % accents.length;
		const targetAccent = accents[accentIndex];
		if (!targetAccent) {
			throw new Error(`Missing mesh accent at index ${accentIndex}.`);
		}

		for (let index = 0; index < balls.length; index += 1) {
			const ball = balls[index];
			const body = ball.body;
			if (!body) continue;
			const t = ball.factor + elapsed * 0.25;
			target.set(
				Math.cos(t) + Math.sin(t) / 10 + ball.offset.x + Math.cos((t / 10) * ball.factor) + (Math.sin(t) * ball.factor) / 10,
				Math.sin(t) + Math.cos(t * 2) / 10 + ball.offset.y + Math.sin((t / 10) * ball.factor) + (Math.cos(t * 2) * ball.factor) / 10,
				Math.sin(t) + Math.cos(t * 2) / 10 + ball.offset.z + Math.cos((t / 10) * ball.factor) + (Math.sin(t * 3) * ball.factor) / 4
			);
			const position = body.translation();
			direction
				.set(target.x - position.x, target.y - position.y, target.z - position.z)
				.normalize()
				.multiplyScalar(0.5);
			body.applyImpulse(direction, true);
			if (index < normalCount) {
				if (index >= fixedDarkCount) {
					ball.color.lerp(targetAccent, 1 - Math.exp(-0.1 * delta));
					normalMesh.setColorAt(index, ball.color);
				}
			}
		}

		while (accumulator >= fixedStep) {
			world.step();
			accumulator -= fixedStep;
		}

		for (let index = 0; index < balls.length; index += 1) {
			const ball = balls[index];
			const body = ball.body;
			if (!body) continue;
			const position = body.translation();
			const bodyRotation = body.rotation();
			ball.position.set(position.x, position.y, position.z);
			rotation.set(bodyRotation.x, bodyRotation.y, bodyRotation.z, bodyRotation.w);
			if (index < normalCount) {
				matrix.compose(ball.position, rotation, scale.setScalar(ball.radius));
				normalMesh.setMatrixAt(index, matrix);
			} else {
				const glassIndex = index - normalCount;
				matrix.compose(ball.position, rotation, scale.setScalar(ball.radius));
				glassMesh.setMatrixAt(glassIndex, matrix);
			}
		}

		normalMesh.instanceMatrix.needsUpdate = true;
		glassMesh.instanceMatrix.needsUpdate = true;
		if (normalMesh.instanceColor) normalMesh.instanceColor.needsUpdate = true;
		renderer.render(scene, camera);
		frame = requestAnimationFrame(render);
	};

	const start = (): void => {
		if (!frame && physicsWorld && visible && !document.hidden && !disposed) {
			lastTime = performance.now();
			frame = requestAnimationFrame(render);
		}
	};
	const onVisibility = (): void => {
		if (document.hidden) {
			if (frame) cancelAnimationFrame(frame);
			frame = 0;
		} else {
			start();
		}
	};

	const initializeEnvironment = async (): Promise<void> => {
		const texture = await new HDRLoader().loadAsync(referenceEnvironmentUrl);
		if (disposed) {
			texture.dispose();
			return;
		}

		texture.mapping = EquirectangularReflectionMapping;
		const pmrem = new PMREMGenerator(renderer);
		try {
			environment = pmrem.fromEquirectangular(texture);
			scene.environment = environment.texture;
		} finally {
			texture.dispose();
			pmrem.dispose();
		}
	};

	const initializePhysics = async (): Promise<void> => {
		const RAPIER = await initializeRapier();
		if (disposed) return;

		physicsWorld = new RAPIER.World({ x: 0, y: 0, z: 0 });
		physicsWorld.timestep = fixedStep;
		for (const ball of balls) {
			const bodyDescriptor = RAPIER.RigidBodyDesc.dynamic()
				.setTranslation(ball.position.x, ball.position.y, ball.position.z)
				.setLinearDamping(50)
				.setAngularDamping(50);
			ball.body = physicsWorld.createRigidBody(bodyDescriptor);
			physicsWorld.createCollider(
				RAPIER.ColliderDesc.ball(ball.radius).setFriction(0.1),
				ball.body
			);
		}

		startTime = performance.now();
		lastTime = startTime;
		start();
	};

	const resizeObserver = new ResizeObserver(resize);
	resizeObserver.observe(host);
	intersection = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		if (visible) start();
		else if (frame) {
			cancelAnimationFrame(frame);
			frame = 0;
		}
	});
	intersection.observe(host);
	document.addEventListener('visibilitychange', onVisibility);
	resize();
	void initializeEnvironment().catch((error: unknown) => {
		if (!disposed) {
			console.error('[FloatingMeshes] Unable to load the reference environment.', error);
		}
	});
	void initializePhysics().catch((error: unknown) => {
		if (!disposed) {
			console.error('[FloatingMeshes] Unable to initialize sphere physics.', error);
		}
	});

	return () => {
		disposed = true;
		if (frame) cancelAnimationFrame(frame);
		resizeObserver.disconnect();
		intersection?.disconnect();
		document.removeEventListener('visibilitychange', onVisibility);
		physicsWorld?.free();
		physicsWorld = undefined;
		environment?.dispose();
		geometry.dispose();
		normalMesh.material.dispose();
		glassMesh.material.dispose();
		renderer.dispose();
		renderer.domElement.remove();
	};
}
