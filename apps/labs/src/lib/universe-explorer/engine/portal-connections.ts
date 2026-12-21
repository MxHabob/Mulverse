import * as THREE from "three";

export type PortalFilament = {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  material: THREE.ShaderMaterial;
  fromId: string;
  toId: string;
  fromInstanceKey: string;
  toInstanceKey: string;
  midZ: number;
};

const FILAMENT_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aTangent;
  attribute vec2 aUv;
  uniform float uHighlight;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vUv = aUv;
    vec3 viewDir = normalize(cameraPosition - position);
    vec3 side = normalize(cross(viewDir, normalize(aTangent)));
    float arch = 0.55 + 0.45 * sin(aUv.x * 3.14159265);
    float halfWidth = mix(0.95, 1.75, uHighlight) * arch;
    vec3 worldPos = position + side * aUv.y * halfWidth;
    vWorldPos = worldPos;
    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  }
`;

const FILAMENT_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uHighlight;
  uniform float uPhase;
  uniform float uLightMode;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.05 + vec3(1.7, 9.2, 3.4);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float t = uTime * 0.45;
    // Domain-warped FBM smoke flowing along the dimensional bridge
    vec3 smokeCoord = vec3(vUv.x * 5.5 - t, vUv.y * 2.2, vWorldPos.z * 0.05 + t * 0.3);
    float warp = fbm(smokeCoord);
    float smoke = fbm(smokeCoord + vec3(warp * 1.35, -warp * 0.9, t * 0.2));

    // Soft Gaussian cross-section + smooth portal endpoint blend
    float distFromCenter = abs(vUv.y);
    float erodedWidth = distFromCenter - (smoke - 0.45) * 0.55;
    float crossMask = 1.0 - smoothstep(0.08, 0.92, erodedWidth);
    float endMask = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));

    // Reveal smoky energy stream & traveling wave ONLY when hovered or selected
    if (uHighlight < 0.01) discard;
    float presence = uHighlight;

    // Traveling energy wave packet moving from Universe A (0.0) -> Universe B (1.0)
    float wavePos = fract(uTime * 0.34 + uPhase * 0.159);
    float waveDist = abs(vUv.x - wavePos);
    float energyWave = exp(-waveDist * waveDist * 26.0);

    float trailAlpha = 0.38 * presence;
    float waveAlpha = energyWave * 0.95 * presence;
    float alpha = crossMask * endMask * smoke * (trailAlpha + waveAlpha) * uOpacity;
    alpha *= mix(1.0, 1.35, uLightMode);
    if (alpha < 0.006) discard;

    vec3 baseCol = mix(uColorA, uColorB, vUv.x);
    vec3 darkCol = baseCol + baseCol * (energyWave * 1.35 + smoke * 0.35 * uHighlight);
    vec3 lightCol = mix(baseCol * 0.38, baseCol * 0.78, energyWave);
    vec3 col = mix(darkCol, lightCol, uLightMode);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.9));
  }
`;

export function createPortalFilament(
  fromPos: THREE.Vector3,
  toPos: THREE.Vector3,
  colorA: THREE.Color,
  colorB: THREE.Color,
  fromId: string,
  toId: string,
  fromInstanceKey: string,
  toInstanceKey: string,
): PortalFilament {
  const mid = fromPos.clone().lerp(toPos, 0.5);
  const dist = fromPos.distanceTo(toPos);
  mid.y += dist * 0.14;

  const curve = new THREE.QuadraticBezierCurve3(fromPos, mid, toPos);
  const segments = 28;
  const vertexCount = (segments + 1) * 2;
  const positions = new Float32Array(vertexCount * 3);
  const tangents = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const pt = curve.getPoint(u);
    const tan = curve.getTangent(u);

    for (let side = 0; side < 2; side++) {
      const idx = i * 2 + side;
      positions[idx * 3] = pt.x;
      positions[idx * 3 + 1] = pt.y;
      positions[idx * 3 + 2] = pt.z;

      tangents[idx * 3] = tan.x;
      tangents[idx * 3 + 1] = tan.y;
      tangents[idx * 3 + 2] = tan.z;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = side === 0 ? -1 : 1;
    }

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aTangent", new THREE.BufferAttribute(tangents, 3));
  geometry.setAttribute("aUv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: FILAMENT_VERTEX_SHADER,
    fragmentShader: FILAMENT_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uHighlight: { value: 0 },
      uPhase: { value: Math.random() * Math.PI * 2 },
      uLightMode: { value: 0 },
      uColorA: { value: colorA.clone() },
      uColorB: { value: colorB.clone() },
    },
  });

  const mesh = new THREE.Mesh(geometry, material);
  return {
    mesh,
    material,
    fromId,
    toId,
    fromInstanceKey,
    toInstanceKey,
    midZ: mid.z,
  };
}
