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
	Vector2,
	Vector3,
	WebGLRenderer
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const accents = ['#8a2be2', '#ff1493', '#ffff00', '#dc143c'];
const dark = new Color('#1a1a1a');

type FloatingBall = {
	position: Vector3;
	velocity: Vector3;
	offset: Vector3;
	factor: number;
	radius: number;
	color: Color;
};

function createBalls(count: number, transparentCount: number): FloatingBall[] {
	const mobile = window.matchMedia('(max-width: 811px)').matches;
	const fixedDarkCount = mobile ? 4 : 7;
	return Array.from({ length: count }, (_, index) => ({
		position: new Vector3(
			(Math.random() - 0.5) * 5,
			(Math.random() - 0.5) * 4,
			(Math.random() - 0.5) * 3
		),
		velocity: new Vector3(),
		offset: new Vector3(
			(Math.random() - 0.5) * (mobile ? 7 : 9),
			(Math.random() - 0.5) * 8,
			(Math.random() - 0.5) * 8
		),
		factor: 20 + Math.random() * 80,
		radius: 0.34 + Math.random() * 0.65,
		color:
			index < fixedDarkCount
				? dark.clone()
				: index < count - transparentCount
					? new Color(accents[0])
					: new Color('#c7d4ca')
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
	camera.position.set(0, 0, 22);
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
	const fixedDarkCount = window.matchMedia('(max-width: 811px)').matches ? 4 : 7;
	const balls = createBalls(count, transparentCount);
	const normalCount = count - transparentCount;
	const geometry = new SphereGeometry(1, 28, 22);
	const normalMesh = new InstancedMesh(
		geometry,
		new MeshStandardMaterial({ roughness: 0.5, metalness: 0.2, vertexColors: true }),
		normalCount
	);
	const glassMesh = new InstancedMesh(
		geometry,
		new MeshPhysicalMaterial({
			color: '#d9e8e4',
			metalness: 0.08,
			roughness: 0.06,
			transmission: 1,
			thickness: 1.6,
			ior: 1.5,
			clearcoat: 1,
			clearcoatRoughness: 0.08,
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

	const pointer = new Vector2(10, 10);
	const pointerWorld = new Vector3();
	const rayPlane = new Vector3();
	const hitPlane = new Vector3(0, 0, 0);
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

	const movePointer = (event: PointerEvent): void => {
		const bounds = host.getBoundingClientRect();
		if (!bounds.width || !bounds.height) return;
		pointer.set(
			((event.clientX - bounds.left) / bounds.width) * 2 - 1,
			-((event.clientY - bounds.top) / bounds.height) * 2 + 1
		);
	};

	const render = (now: number): void => {
		frame = 0;
		if (disposed || document.hidden || !visible) return;
		const delta = Math.min((now - lastTime) / 1000, 0.04);
		lastTime = now;
		const elapsed = (now - startTime) * 0.001;
		const targetAccent = new Color(accents[Math.floor(elapsed / 5) % accents.length]);
		const bounds = host.getBoundingClientRect();
		rayPlane.set(pointer.x * camera.aspect, pointer.y, 0.5).unproject(camera);
		pointerWorld.copy(rayPlane).sub(camera.position).multiplyScalar(-camera.position.z / rayPlane.z).add(camera.position);

		for (let index = 0; index < balls.length; index += 1) {
			const ball = balls[index];
			const t = ball.factor + elapsed * 0.25;
			const target = new Vector3(
				Math.cos(t) + Math.sin(t) / 10 + ball.offset.x + Math.cos((t / 10) * ball.factor) + (Math.sin(t) * ball.factor) / 10,
				Math.sin(t) + Math.cos(t * 2) / 10 + ball.offset.y + Math.sin((t / 10) * ball.factor) + (Math.cos(t * 2) * ball.factor) / 10,
				Math.sin(t) + Math.cos(t * 2) / 10 + ball.offset.z + Math.cos((t / 10) * ball.factor) + (Math.sin(t * 3) * ball.factor) / 4
			);
			const direction = target.sub(ball.position);
			ball.velocity.addScaledVector(direction, delta * 0.55);
			ball.velocity.multiplyScalar(Math.max(0, 1 - delta * 0.42));

			if (pointer.x < 9 && bounds.width && bounds.height) {
				const away = ball.position.clone().sub(pointerWorld);
				const distance = away.length();
				if (distance < 3.2 && distance > 0) {
					ball.velocity.addScaledVector(away.normalize(), (3.2 - distance) * delta * 7);
				}
			}

			ball.position.addScaledVector(ball.velocity, delta * 2.4);
			if (index < normalCount) {
				if (index >= fixedDarkCount) {
					ball.color.lerp(targetAccent, Math.min(1, delta * 1.6));
					normalMesh.setColorAt(index, ball.color);
				}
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
		if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			frame = requestAnimationFrame(render);
		}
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
	host.addEventListener('pointermove', movePointer, { passive: true });
	document.addEventListener('visibilitychange', onVisibility);
	resize();
	render(startTime);
	start();

	return () => {
		disposed = true;
		if (frame) cancelAnimationFrame(frame);
		resizeObserver.disconnect();
		intersection?.disconnect();
		host.removeEventListener('pointermove', movePointer);
		document.removeEventListener('visibilitychange', onVisibility);
		geometry.dispose();
		normalMesh.material.dispose();
		glassMesh.material.dispose();
		environment.dispose();
		renderer.dispose();
		renderer.domElement.remove();
	};
}
