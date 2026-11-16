import {
	AmbientLight,
	Color,
	DynamicDrawUsage,
	DirectionalLight,
	Group,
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
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function readColorToken(name: string): Color {
	const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
	if (!value) throw new Error(`Missing color token: ${name}`);
	return new Color(value);
}

type FloatingBall = {
	position: Vector3;
	velocity: Vector3;
	offset: Vector3;
	factor: number;
	radius: number;
	color: Color;
};

function createBalls(
	count: number,
	transparentCount: number,
	dark: Color,
	firstAccent: Color
): FloatingBall[] {
	const mobile = window.matchMedia('(max-width: 811px)').matches;
	const fixedDarkCount = mobile ? 4 : 7;
	const spread = (range: number): number => (Math.random() - 0.5) * range;
	return Array.from({ length: count }, (_, index) => ({
		position: new Vector3(spread(mobile ? 10 : 20), spread(10), spread(20)),
		velocity: new Vector3(),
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

function resolveBallCollisions(balls: FloatingBall[]): void {
	const offset = new Vector3();
	const normal = new Vector3();
	const relativeVelocity = new Vector3();
	const volumeFactor = (4 / 3) * Math.PI;

	for (let firstIndex = 0; firstIndex < balls.length; firstIndex += 1) {
		const first = balls[firstIndex];
		if (!first) continue;

		for (let secondIndex = firstIndex + 1; secondIndex < balls.length; secondIndex += 1) {
			const second = balls[secondIndex];
			if (!second) continue;

			offset.subVectors(second.position, first.position);
			const minimumDistance = first.radius + second.radius;
			const distanceSquared = offset.lengthSq();
			if (distanceSquared >= minimumDistance * minimumDistance) continue;

			const distance = Math.sqrt(distanceSquared);
			if (distance > 0.0001) normal.copy(offset).multiplyScalar(1 / distance);
			else normal.set(firstIndex % 2 ? -1 : 1, 0, 0);

			const firstInverseMass = 1 / (volumeFactor * first.radius ** 3);
			const secondInverseMass = 1 / (volumeFactor * second.radius ** 3);
			const totalInverseMass = firstInverseMass + secondInverseMass;
			const correction = (minimumDistance - distance) / totalInverseMass;
			first.position.addScaledVector(normal, -correction * firstInverseMass);
			second.position.addScaledVector(normal, correction * secondInverseMass);

			const relativeSpeed = relativeVelocity
				.subVectors(second.velocity, first.velocity)
				.dot(normal);
			if (relativeSpeed < 0) {
				const impulse = -relativeSpeed / totalInverseMass;
				first.velocity.addScaledVector(normal, -impulse * firstInverseMass);
				second.velocity.addScaledVector(normal, impulse * secondInverseMass);
			}
		}
	}
}

export function createFloatingMeshScene(host: HTMLElement): () => void {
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
	scene.add(new AmbientLight(0xffffff, Math.PI));

	const keyLight = new DirectionalLight(0xffffff, 3.2);
	keyLight.position.set(5, 7, 8);
	scene.add(keyLight);

	const fillLight = new DirectionalLight(0xb7c7d2, 1.8);
	fillLight.position.set(-6, -2, 5);
	scene.add(fillLight);

	const pmrem = new PMREMGenerator(renderer);
	const room = new RoomEnvironment();
	const environment = pmrem.fromScene(room, 0.04);
	scene.environment = environment.texture;
	room.dispose();
	pmrem.dispose();

	const count = window.matchMedia('(max-width: 811px)').matches ? 12 : 18;
	const transparentCount = window.matchMedia('(max-width: 811px)').matches ? 3 : 5;
	const accents: [Color, Color, Color, Color] = [
		new Color('#8A2BE2'),
		new Color('#FF1493'),
		new Color('#FFFF00'),
		new Color('#DC143C')
	];
	const dark = new Color('#1A1A1A');
	const glass = readColorToken('--portfolio-mesh-glass');
	const fixedDarkCount = window.matchMedia('(max-width: 811px)').matches ? 4 : 7;
	const balls = createBalls(count, transparentCount, dark, accents[0]);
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
			color: glass,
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
	let frame = 0;
	let startTime = performance.now();
	let lastTime = startTime;
	let visible = true;
	let disposed = false;
	let intersection: IntersectionObserver | undefined;

	const resize = (): void => {
		const { width, height } = host.getBoundingClientRect();
		if (!width || !height || disposed) return;
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
		renderer.setSize(width, height, false);
	};

	const render = (now: number): void => {
		frame = 0;
		if (disposed || document.hidden || !visible) return;
		const delta = Math.min((now - lastTime) / 1000, 0.04);
		lastTime = now;
		const elapsed = Math.max(0, (now - startTime) * 0.001);
		const accentIndex = Math.floor(elapsed / 5) % accents.length;
		const targetAccent = accents[accentIndex];
		if (!targetAccent) {
			throw new Error(`Missing mesh accent at index ${accentIndex}.`);
		}

		for (let index = 0; index < balls.length; index += 1) {
			const ball = balls[index];
			const t = ball.factor + elapsed * 0.25;
			const target = new Vector3(
				Math.cos(t) + Math.sin(t) / 10 + ball.offset.x + Math.cos((t / 10) * ball.factor) + (Math.sin(t) * ball.factor) / 10,
				Math.sin(t) + Math.cos(t * 2) / 10 + ball.offset.y + Math.sin((t / 10) * ball.factor) + (Math.cos(t * 2) * ball.factor) / 10,
				Math.sin(t) + Math.cos(t * 2) / 10 + ball.offset.z + Math.cos((t / 10) * ball.factor) + (Math.sin(t * 3) * ball.factor) / 4
			);
			const direction = target.sub(ball.position);
			const mass = (4 / 3) * Math.PI * ball.radius ** 3;
			ball.velocity.addScaledVector(direction.normalize(), 0.5 / mass);
			ball.velocity.multiplyScalar(Math.exp(-50 * delta));
			ball.position.addScaledVector(ball.velocity, delta);
			if (index < normalCount) {
				if (index >= fixedDarkCount) {
					ball.color.lerp(targetAccent, 1 - Math.exp(-0.1 * delta));
					normalMesh.setColorAt(index, ball.color);
				}
			}
		}

		resolveBallCollisions(balls);
		for (let index = 0; index < balls.length; index += 1) {
			const ball = balls[index];
			if (!ball) continue;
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
		if (!frame && visible && !document.hidden && !disposed) {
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
	render(startTime);
	start();

	return () => {
		disposed = true;
		if (frame) cancelAnimationFrame(frame);
		resizeObserver.disconnect();
		intersection?.disconnect();
		document.removeEventListener('visibilitychange', onVisibility);
		geometry.dispose();
		normalMesh.material.dispose();
		glassMesh.material.dispose();
		environment.dispose();
		renderer.dispose();
		renderer.domElement.remove();
	};
}
