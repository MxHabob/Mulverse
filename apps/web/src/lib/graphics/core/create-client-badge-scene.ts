import {
	AmbientLight,
	CatmullRomCurve3,
	DirectionalLight,
	DoubleSide,
	Group,
	Mesh,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	PCFShadowMap,
	PerspectiveCamera,
	PMREMGenerator,
	RepeatWrapping,
	Scene,
	SRGBColorSpace,
	TextureLoader,
	TubeGeometry,
	Vector3,
	WebGLRenderer
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export async function createClientBadgeScene(
	host: HTMLElement,
	company: number
): Promise<() => void> {
	const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
	renderer.setClearColor(0, 0);
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = PCFShadowMap;
	renderer.domElement.setAttribute('aria-hidden', 'true');
	renderer.domElement.style.cssText =
		'position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none';
	host.append(renderer.domElement);

	const scene = new Scene();
	const camera = new PerspectiveCamera(25, 1, 0.1, 100);
	camera.position.set(0, 0.5, 10);
	scene.add(new AmbientLight(0xffffff, Math.PI));

	const keyLight = new DirectionalLight(0xffffff, 3.2);
	keyLight.position.set(5, 5, 5);
	keyLight.castShadow = true;
	scene.add(keyLight);

	const fillLight = new DirectionalLight(0xe5efff, 1.8);
	fillLight.position.set(-5, 3, 5);
	scene.add(fillLight);
	const backLight = new DirectionalLight(0xffffff, 1.2);
	backLight.position.set(0, 5, -5);
	scene.add(backLight);

	const pmrem = new PMREMGenerator(renderer);
	const room = new RoomEnvironment();
	const environment = pmrem.fromScene(room, 0.04);
	scene.environment = environment.texture;
	room.dispose();
	pmrem.dispose();

	const tagTexture = await new TextureLoader().loadAsync(`/portfolio/model/Tagcompany${company}.png`);
	tagTexture.flipY = false;
	tagTexture.colorSpace = SRGBColorSpace;
	tagTexture.wrapS = RepeatWrapping;
	tagTexture.wrapT = RepeatWrapping;

	const ribbonTexture = await new TextureLoader().loadAsync(`/portfolio/model/Bandcompany${company}.png`);
	ribbonTexture.colorSpace = SRGBColorSpace;
	ribbonTexture.wrapS = RepeatWrapping;
	ribbonTexture.wrapT = RepeatWrapping;
	ribbonTexture.repeat.set(-3, 1);

	const gltf = await new GLTFLoader().loadAsync('/portfolio/model/Tag.glb');
	const cardNode = gltf.scene.getObjectByName('card');
	const clipNode = gltf.scene.getObjectByName('clip');
	const clampNode = gltf.scene.getObjectByName('clamp');
	const cardGeometry = cardNode instanceof Mesh ? cardNode.geometry : undefined;
	const clipGeometry = clipNode instanceof Mesh ? clipNode.geometry : undefined;
	const clampGeometry = clampNode instanceof Mesh ? clampNode.geometry : undefined;
	if (!cardGeometry || !clipGeometry || !clampGeometry) {
		gltf.scene.traverse((object) => {
			if (object instanceof Mesh) object.geometry.dispose();
		});
		throw new Error('The client badge model is missing its card, clip, or clamp mesh.');
	}

	const tagGroup = new Group();
	tagGroup.position.set(0, 1.3, -0.05);
	const card = new Mesh(
		cardGeometry,
		new MeshPhysicalMaterial({
			map: tagTexture,
			clearcoat: 1,
			clearcoatRoughness: 0.15,
			roughness: 0.5,
			metalness: 0.4,
			iridescence: 0.3
		})
	);
	const metal = new MeshStandardMaterial({
		color: '#d9d9d9',
		metalness: 0.82,
		roughness: 0.24,
		envMapIntensity: 1.2
	});
	const clip = new Mesh(clipGeometry, metal);
	const clamp = new Mesh(clampGeometry, metal);
	for (const mesh of [card, clip, clamp]) {
		mesh.castShadow = true;
		mesh.receiveShadow = true;
	}
	tagGroup.add(card, clip, clamp);
	tagGroup.scale.setScalar(2.25);
	scene.add(tagGroup);

	const fixed = new Vector3(0, 3.1, 0);
	const joint1 = new Vector3(0.18, 2.25, 0);
	const joint2 = new Vector3(0.34, 1.55, 0);
	const joint3 = new Vector3(0.45, 0.85, 0);
	const curve = new CatmullRomCurve3([joint3, joint2, joint1, fixed]);
	const ribbonGeometry = new TubeGeometry(curve, 32, 0.08, 8, false);
	const ribbon = new Mesh(
		ribbonGeometry,
		new MeshStandardMaterial({ color: '#ffffff', map: ribbonTexture, roughness: 0.8, side: DoubleSide })
	);
	ribbon.frustumCulled = false;
	scene.add(ribbon);

	const resize = (): void => {
		const { width, height } = host.getBoundingClientRect();
		if (!width || !height) return;
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
		renderer.setSize(width, height, false);
		renderer.render(scene, camera);
	};
	const resizeObserver = new ResizeObserver(resize);
	resizeObserver.observe(host);
	let animationFrame = 0;
	let disposed = false;
	let visible = false;
	let lastTime = performance.now();
	let time = 0;
	let scrollImpulse = 0;
	let scrollY = window.scrollY;
	const onScroll = (): void => {
		const nextScrollY = window.scrollY;
		scrollImpulse = Math.max(-1, Math.min(1, (nextScrollY - scrollY) * 0.01));
		scrollY = nextScrollY;
	};
	const onPointerMove = (event: PointerEvent): void => {
		const bounds = host.getBoundingClientRect();
		if (!bounds.width) return;
		tagGroup.rotation.z += (event.clientX - (bounds.left + bounds.width / 2)) / bounds.width * 0.025;
		tagGroup.rotation.x += (event.clientY - (bounds.top + bounds.height / 2)) / bounds.height * -0.025;
	};

	const render = (now: number): void => {
		animationFrame = 0;
		if (disposed || document.hidden || !visible) return;
		const delta = Math.min((now - lastTime) / 1000, 0.04);
		lastTime = now;
		time += delta;
		joint1.y += (2.25 + Math.sin(time * 1.2) * 0.18 + scrollImpulse * 0.12 - joint1.y) * delta * 5;
		joint2.y += (1.55 + Math.sin(time * 1.5 + 0.7) * 0.25 + scrollImpulse * 0.2 - joint2.y) * delta * 5;
		joint3.y += (0.85 + Math.sin(time * 1.8 + 1.2) * 0.32 + scrollImpulse * 0.3 - joint3.y) * delta * 5;
		joint1.x += (0.18 + Math.sin(time * 1.1) * 0.12 - joint1.x) * delta * 4;
		joint2.x += (0.34 + Math.sin(time * 1.4 + 0.5) * 0.2 - joint2.x) * delta * 4;
		joint3.x += (0.45 + Math.sin(time * 1.7 + 1) * 0.28 - joint3.x) * delta * 4;
		scrollImpulse *= Math.max(0, 1 - delta * 2.5);
		curve.points[0].copy(joint3);
		curve.points[1].copy(joint2);
		curve.points[2].copy(joint1);
		curve.points[3].copy(fixed);
		ribbon.geometry.dispose();
		ribbon.geometry = new TubeGeometry(curve, 32, 0.08, 8, false);

		tagGroup.rotation.y = Math.sin(time * 0.65) * 0.16;
		tagGroup.rotation.z += (Math.sin(time * 0.85) * 0.08 - tagGroup.rotation.z) * delta * 1.6;
		tagGroup.position.x = Math.sin(time * 0.9) * 0.18;
		tagGroup.position.y = 1.3 + Math.sin(time * 1.3) * 0.16 + scrollImpulse * 0.5;
		renderer.render(scene, camera);

		if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			animationFrame = requestAnimationFrame(render);
		}
	};

	const start = (): void => {
		if (!animationFrame && visible && !document.hidden && !disposed) {
			lastTime = performance.now();
			animationFrame = requestAnimationFrame(render);
		}
	};
	const onVisibility = (): void => {
		if (document.hidden) {
			if (animationFrame) cancelAnimationFrame(animationFrame);
			animationFrame = 0;
		} else {
			start();
		}
	};
	const intersection = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting && entry.intersectionRatio >= 0.7;
		if (visible) start();
		else if (animationFrame) {
			cancelAnimationFrame(animationFrame);
			animationFrame = 0;
		}
	}, { threshold: 0.7 });
	intersection.observe(host);
	document.addEventListener('visibilitychange', onVisibility);

	resize();
	window.addEventListener('scroll', onScroll, { passive: true });
	host.addEventListener('pointermove', onPointerMove, { passive: true });

	return () => {
		disposed = true;
		if (animationFrame) cancelAnimationFrame(animationFrame);
		window.removeEventListener('scroll', onScroll);
		host.removeEventListener('pointermove', onPointerMove);
		resizeObserver.disconnect();
		intersection.disconnect();
		document.removeEventListener('visibilitychange', onVisibility);
		ribbon.geometry.dispose();
		tagGroup.traverse((object) => {
			if (object instanceof Mesh) object.geometry.dispose();
		});
		card.material.dispose();
		metal.dispose();
		tagTexture.dispose();
		ribbonTexture.dispose();
		environment.dispose();
		renderer.dispose();
		renderer.domElement.remove();
	};
}
