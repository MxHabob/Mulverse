import * as THREE from "three";

export type SpaceBackdrop = {
  points: THREE.Points;
  update: (time: number, reducedMotion: boolean) => void;
  setTheme: (isLight: boolean) => void;
  dispose: () => void;
};

export function createSpaceBackdrop(count = 1600): SpaceBackdrop {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const c1 = new THREE.Color("#E2E8F0");
  const c2 = new THREE.Color("#60A5FA");
  const c3 = new THREE.Color("#A855F7");

  for (let i = 0; i < count; i++) {
    const r = 45 + Math.random() * 140;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);

    const pick = Math.random();
    const col = pick > 0.85 ? c3 : pick > 0.6 ? c2 : c1;
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uPixelRatio: {
        value:
          typeof window !== "undefined"
            ? Math.min(window.devicePixelRatio, 2)
            : 1,
      },
      uLightMode: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uPixelRatio;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(2.6 * uPixelRatio * (65.0 / -mvPosition.z), 0.8, 3.8);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uLightMode;
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        float falloff = smoothstep(0.5, 0.05, d);
        vec3 darkModeCol = vColor;
        vec3 lightModeCol = mix(vec3(0.20, 0.24, 0.30), vColor * 0.36, 0.45);
        vec3 col = mix(darkModeCol, lightModeCol, uLightMode);
        float alpha = falloff * mix(0.58, 0.34, uLightMode);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = -10;

  return {
    points,
    update(time: number, reducedMotion: boolean) {
      if (!reducedMotion) {
        points.rotation.y = time * 0.006;
      }
    },
    setTheme(isLight: boolean) {
      material.uniforms.uLightMode.value = isLight ? 1 : 0;
      const targetBlending = isLight
        ? THREE.NormalBlending
        : THREE.AdditiveBlending;
      if (material.blending !== targetBlending) {
        material.blending = targetBlending;
        material.needsUpdate = true;
      }
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
