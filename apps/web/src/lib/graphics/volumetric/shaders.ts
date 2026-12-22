// Auto-ported from cullenwebber/three-volumetric-light

export const ascii_frag = `uniform sampler2D uAtlas;
uniform float uGlyphCount;
uniform float uCellSize;
uniform vec3 uColor;
uniform vec3 uLightPosition;
uniform float uTime;
uniform float uMorph;

varying vec3 vNormal;
varying vec3 vWorldPos;

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
	vec2 cell = floor(gl_FragCoord.xy / uCellSize);
	vec2 cellUv = fract(gl_FragCoord.xy / uCellSize);

	vec3 N = normalize(vNormal);
	vec3 L = normalize(uLightPosition - vWorldPos);
	vec3 V = normalize(cameraPosition - vWorldPos);
	float diffuse = clamp(dot(N, L), 0.0, 1.0);
	float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.0);

	float pulse = uMorph * (1.0 - uMorph) * 4.0;
	float grain = (hash(cell) - 0.5) * 0.3;
	float flicker =
		(hash(cell + floor(uTime * 6.0)) - 0.5) * (0.12 + 0.5 * pulse);
	float lum = clamp(diffuse * 0.7 + fresnel * 0.5 + grain + flicker, 0.0, 1.0);

	float glyph = floor(lum * (uGlyphCount - 1.0) + 0.5);
	vec2 atlasUv = vec2((glyph + cellUv.x) / uGlyphCount, cellUv.y);
	float mask = texture2D(uAtlas, atlasUv).r;

	float alpha = mask * (0.35 + 0.65 * lum);
	if (alpha < 0.02) discard;

	gl_FragColor = vec4(uColor * (0.4 + 1.1 * lum), alpha);

	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}
`;

export const ascii_vert = `attribute vec3 aTargetPosition;
attribute vec3 aTargetNormal;

uniform float uMorph;
uniform float uTime;

varying vec3 vNormal;
varying vec3 vWorldPos;

void main() {
	float t = smoothstep(0.0, 1.0, uMorph);
	vec3 morphed = mix(position, aTargetPosition, t);
	vec3 nrm = normalize(mix(normal, aTargetNormal, t));

	float pulse = t * (1.0 - t) * 4.0;
	morphed += nrm * sin(morphed.x * 7.0 + morphed.y * 9.0 + uTime * 4.0) * 0.12 * pulse;

	vNormal = normalize(mat3(modelMatrix) * nrm);
	vec4 worldPos = modelMatrix * vec4(morphed, 1.0);
	vWorldPos = worldPos.xyz;
	gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const background_frag = `uniform vec3 uColorTop;
uniform vec3 uColorBottom;
varying vec2 vUv;

float hash(uvec2 v) {
	v = v * 1664525u + 1013904223u;
	v.x += v.y * 1664525u;
	v.y += v.x * 1664525u;
	v ^= v >> 16u;
	v.x += v.y * 1664525u;
	v.y += v.x * 1664525u;
	v ^= v >> 16u;
	return float(v.x) * (1.0 / 4294967296.0);
}

void main() {
	vec3 color = mix(uColorBottom, uColorTop, smoothstep(0.0, 1.0, vUv.y));
	gl_FragColor = vec4(color, 1.0);
	#include <tonemapping_fragment>
	#include <colorspace_fragment>

	gl_FragColor.rgb +=
		(hash(uvec2(gl_FragCoord.xy)) - 0.5) * (1.5 / 255.0);
}
`;

export const background_vert = `varying vec2 vUv;

void main() {
	vUv = uv;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const beam_frag = `#include <packing>

varying vec3 vWorldPosition;

uniform sampler2DShadow uShadowMap;
uniform mat4 uShadowMatrix;
uniform bool uShadowReady;

uniform sampler2D uSceneDepth;
uniform bool uDepthReady;
uniform vec2 uResolution;
uniform float uCameraNear;
uniform float uCameraFar;
uniform vec3 uCameraForward;

uniform vec3 uLightPosition;
uniform vec3 uLightDirection;
uniform vec3 uBeamUp;
uniform vec3 uBeamRight;
uniform float uCosInner;
uniform float uCosOuter;
uniform float uSinOuter;

uniform vec3 uBoxMin;
uniform vec3 uBoxMax;

uniform vec3 uColorCore;
uniform vec3 uColorTop;
uniform vec3 uColorBottom;

uniform float uCosHalo;
uniform float uHaloIntensity;
uniform float uShadowStrength;

uniform float uSmokeScale;
uniform float uSmokeStrength;
uniform float uSmokeRamp;

uniform float uIntensity;
uniform float uAttenuation;
uniform float uFalloff;
uniform float uTime;

vec2 intersectBox(vec3 ro, vec3 rd, vec3 bmin, vec3 bmax) {
	vec3 inv = 1.0 / rd;
	vec3 t0 = (bmin - ro) * inv;
	vec3 t1 = (bmax - ro) * inv;
	vec3 tmin = min(t0, t1);
	vec3 tmax = max(t0, t1);
	return vec2(
		max(max(tmin.x, tmin.y), tmin.z),
		min(min(tmax.x, tmax.y), tmax.z)
	);
}

float shadowVisibility(vec3 worldPos) {
	if (!uShadowReady) return 1.0;
	vec4 coord = uShadowMatrix * vec4(worldPos, 1.0);
	vec3 sc = coord.xyz / coord.w;
	if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0) {
		return 1.0;
	}

	return texture(uShadowMap, vec3(sc.xy, sc.z - 0.002));
}

float hash(vec2 p) {
	uvec2 v = uvec2(ivec2(floor(p)));
	v = v * 1664525u + 1013904223u;
	v.x += v.y * 1664525u;
	v.y += v.x * 1664525u;
	v ^= v >> 16u;
	v.x += v.y * 1664525u;
	v.y += v.x * 1664525u;
	v ^= v >> 16u;
	return float(v.x) * (1.0 / 4294967296.0);
}

uvec3 pcg3d(uvec3 v) {
	v = v * 1664525u + 1013904223u;
	v.x += v.y * v.z;
	v.y += v.z * v.x;
	v.z += v.x * v.y;
	v ^= v >> 16u;
	v.x += v.y * v.z;
	v.y += v.z * v.x;
	v.z += v.x * v.y;
	return v;
}

float hash3(vec3 p) {
	uvec3 v = pcg3d(uvec3(ivec3(floor(p))));
	return float(v.x) * (1.0 / 4294967296.0);
}

float valueNoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
		mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
		u.y
	);
}

float fbm(vec2 p) {
	float v = 0.0;
	float a = 0.5;
	for (int i = 0; i < 3; i++) {
		v += a * valueNoise(p);
		p *= 2.1;
		a *= 0.5;
	}
	return v;
}

float valueNoise3(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	vec3 u = f * f * (3.0 - 2.0 * f);
	float n000 = hash3(i);
	float n100 = hash3(i + vec3(1.0, 0.0, 0.0));
	float n010 = hash3(i + vec3(0.0, 1.0, 0.0));
	float n110 = hash3(i + vec3(1.0, 1.0, 0.0));
	float n001 = hash3(i + vec3(0.0, 0.0, 1.0));
	float n101 = hash3(i + vec3(1.0, 0.0, 1.0));
	float n011 = hash3(i + vec3(0.0, 1.0, 1.0));
	float n111 = hash3(i + vec3(1.0, 1.0, 1.0));
	return mix(
		mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y),
		mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y),
		u.z
	);
}

float smokeFbm(vec3 p) {
	float v = 0.0;
	float a = 0.6;
	for (int i = 0; i < 2; i++) {
		v += a * valueNoise3(p);
		p *= 2.3;
		a *= 0.5;
	}
	return v;
}

vec3 sampleBeam(vec3 p) {
	vec3 toP = p - uLightPosition;
	float dist = length(toP);
	vec3 ld = toP / dist;

	float cosA = dot(ld, uLightDirection);

	float halo = pow(clamp((cosA - uCosHalo) / (1.0 - uCosHalo), 0.0, 1.0), 2.0);
	if (halo <= 0.001) return vec3(0.0);

	float angular = smoothstep(uCosOuter, uCosInner, cosA);

	float visibility = shadowVisibility(p);
	float attenuation = 1.0 / (1.0 + uAttenuation * dist * dist);

	attenuation *= exp(-dist * uFalloff);

	float coneRadius = max(dist * uSinOuter, 0.001);
	float signedV = clamp(dot(toP, uBeamUp) / coneRadius, -1.5, 1.5);

	vec3 color = mix(uColorBottom, uColorTop, smoothstep(-1.1, 1.1, signedV));
	color = mix(uColorCore, color, smoothstep(0.15, 0.85, abs(signedV)));

	float bandCoord = dot(toP, uBeamUp);
	float alongCoord = dot(toP, uBeamRight);
	float streak = fbm(vec2(
		bandCoord * 1.4 + uTime * 0.05,
		alongCoord * 0.12 - uTime * 0.02
	));
	streak = 0.7 + 0.6 * streak;

	float smokeAmount = uSmokeStrength * smoothstep(2.0, uSmokeRamp, dist);
	float smoke = 1.0;
	if (smokeAmount > 0.01) {
		vec3 smokeCoord = p * uSmokeScale
			+ vec3(0.0, uTime * 0.1, 0.0)
			- uLightDirection * (uTime * 0.5);
		smoke = mix(1.0, 0.35 + 1.3 * smokeFbm(smokeCoord), smokeAmount);
	}

	float shade = mix(1.0, visibility, uShadowStrength);

	vec3 hazeColor = mix(color, vec3(dot(color, vec3(0.333))), 0.45 * smoothstep(0.8, 1.5, abs(signedV)));
	vec3 beam = color * angular * streak * visibility * smoke;
	vec3 haze = hazeColor * halo * uHaloIntensity * mix(1.0, smoke, 0.35) * shade;

	vec3 dEdge = min(p - uBoxMin, uBoxMax - p);
	float edgeFade = smoothstep(0.0, 1.4, min(dEdge.y, dEdge.z));

	return (beam + haze) * attenuation * edgeFade * uIntensity;
}

float ignDither(vec2 p) {
	p += mod(floor(uTime * 60.0), 64.0) * 5.588238;
	return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
	vec3 ro = cameraPosition;
	vec3 rd = normalize(vWorldPosition - cameraPosition);

	vec2 hit = intersectBox(ro, rd, uBoxMin, uBoxMax);
	float tNear = max(hit.x, 0.0);
	float tFar = hit.y;

	if (uDepthReady) {
		float depth = texture2D(uSceneDepth, gl_FragCoord.xy / uResolution).x;
		if (depth < 1.0) {
			float viewZ = perspectiveDepthToViewZ(depth, uCameraNear, uCameraFar);
			float tScene = -viewZ / max(dot(rd, uCameraForward), 0.0001);
			tFar = min(tFar, tScene);
		}
	}
	if (tFar <= tNear) discard;

	float stepLength = (tFar - tNear) / float(STEPS);
	float dither = ignDither(gl_FragCoord.xy);
	float t = tNear + dither * stepLength;

	vec3 accumulated = vec3(0.0);
	for (int i = 0; i < STEPS; i++) {
		vec3 p = ro + rd * t;
		accumulated += sampleBeam(p) * stepLength;
		t += stepLength;
	}

	gl_FragColor = vec4(accumulated, 1.0);
}
`;

export const beam_vert = `varying vec3 vWorldPosition;

void main() {
	vec4 worldPosition = modelMatrix * vec4(position, 1.0);
	vWorldPosition = worldPosition.xyz;
	gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

export const bloomDownsample_frag = `

uniform sampler2D tInput;
uniform vec2 uTexel;
#ifdef PREFILTER
uniform float uThreshold;
uniform float uKnee;
#endif
varying vec2 vUv;

void main() {
	vec3 a = texture2D(tInput, vUv + uTexel * vec2(-2.0,  2.0)).rgb;
	vec3 b = texture2D(tInput, vUv + uTexel * vec2( 0.0,  2.0)).rgb;
	vec3 c = texture2D(tInput, vUv + uTexel * vec2( 2.0,  2.0)).rgb;
	vec3 d = texture2D(tInput, vUv + uTexel * vec2(-2.0,  0.0)).rgb;
	vec3 e = texture2D(tInput, vUv).rgb;
	vec3 f = texture2D(tInput, vUv + uTexel * vec2( 2.0,  0.0)).rgb;
	vec3 g = texture2D(tInput, vUv + uTexel * vec2(-2.0, -2.0)).rgb;
	vec3 h = texture2D(tInput, vUv + uTexel * vec2( 0.0, -2.0)).rgb;
	vec3 i = texture2D(tInput, vUv + uTexel * vec2( 2.0, -2.0)).rgb;
	vec3 j = texture2D(tInput, vUv + uTexel * vec2(-1.0,  1.0)).rgb;
	vec3 k = texture2D(tInput, vUv + uTexel * vec2( 1.0,  1.0)).rgb;
	vec3 l = texture2D(tInput, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
	vec3 m = texture2D(tInput, vUv + uTexel * vec2( 1.0, -1.0)).rgb;

#ifdef PREFILTER
	vec3 boxCC = (j + k + l + m) * 0.25;
	vec3 boxTL = (a + b + d + e) * 0.25;
	vec3 boxTR = (b + c + e + f) * 0.25;
	vec3 boxBL = (d + e + g + h) * 0.25;
	vec3 boxBR = (e + f + h + i) * 0.25;
	float wCC = 0.5 / (1.0 + max(boxCC.r, max(boxCC.g, boxCC.b)));
	float wTL = 0.125 / (1.0 + max(boxTL.r, max(boxTL.g, boxTL.b)));
	float wTR = 0.125 / (1.0 + max(boxTR.r, max(boxTR.g, boxTR.b)));
	float wBL = 0.125 / (1.0 + max(boxBL.r, max(boxBL.g, boxBL.b)));
	float wBR = 0.125 / (1.0 + max(boxBR.r, max(boxBR.g, boxBR.b)));
	vec3 color = (boxCC * wCC + boxTL * wTL + boxTR * wTR + boxBL * wBL + boxBR * wBR)
		/ (wCC + wTL + wTR + wBL + wBR);

	float brightness = max(color.r, max(color.g, color.b));
	float soft = clamp(brightness - uThreshold + uKnee, 0.0, 2.0 * uKnee);
	soft = soft * soft / (4.0 * uKnee + 1e-4);
	color *= max(soft, brightness - uThreshold) / max(brightness, 1e-4);
#else
	vec3 color = e * 0.125
		+ (a + c + g + i) * 0.03125
		+ (b + d + f + h) * 0.0625
		+ (j + k + l + m) * 0.125;
#endif

	gl_FragColor = vec4(color, 1.0);
}
`;

export const bloomUpsample_frag = `

uniform sampler2D tInput;
uniform vec2 uTexel;
uniform float uRadius;
varying vec2 vUv;

void main() {
	vec2 d = uTexel * uRadius;
	vec3 color = texture2D(tInput, vUv + vec2(-d.x,  d.y)).rgb;
	color += texture2D(tInput, vUv + vec2( 0.0,  d.y)).rgb * 2.0;
	color += texture2D(tInput, vUv + vec2( d.x,  d.y)).rgb;
	color += texture2D(tInput, vUv + vec2(-d.x,  0.0)).rgb * 2.0;
	color += texture2D(tInput, vUv).rgb * 4.0;
	color += texture2D(tInput, vUv + vec2( d.x,  0.0)).rgb * 2.0;
	color += texture2D(tInput, vUv + vec2(-d.x, -d.y)).rgb;
	color += texture2D(tInput, vUv + vec2( 0.0, -d.y)).rgb * 2.0;
	color += texture2D(tInput, vUv + vec2( d.x, -d.y)).rgb;
	gl_FragColor = vec4(color / 16.0, 1.0);
}
`;

export const fullscreen_vert = `varying vec2 vUv;

void main() {
	vUv = uv;
	gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const particles_frag = `#include <packing>

uniform sampler2DShadow uShadowMap;
uniform mat4 uShadowMatrix;
uniform bool uShadowReady;

uniform sampler2D uSceneDepth;
uniform bool uDepthReady;
uniform vec2 uResolution;
uniform float uCameraNear;
uniform float uCameraFar;

uniform float uIntensity;

varying vec3 vColor;
varying float vFade;
varying vec3 vWorldPosition;
varying float vViewZ;
varying float vBlur;

float hexDist(vec2 p) {
	p = abs(p);
	return max(dot(p, vec2(0.8660254, 0.5)), p.y) / 0.8660254;
}

void main() {

	float dist = hexDist(gl_PointCoord - 0.5);
	float inner = mix(0.36, 0.2, vBlur);
	float alpha = smoothstep(0.5, inner, dist);
	alpha *= mix(1.0, 0.7 + 0.6 * smoothstep(0.15, 0.45, dist), vBlur);
	if (alpha <= 0.01) discard;

	if (uDepthReady) {
		float depth = texture2D(uSceneDepth, gl_FragCoord.xy / uResolution).x;
		if (depth < 1.0) {
			float sceneViewZ = perspectiveDepthToViewZ(depth, uCameraNear, uCameraFar);
			if (vViewZ < sceneViewZ) discard;
		}
	}

	float visibility = 1.0;
	if (uShadowReady) {
		vec4 coord = uShadowMatrix * vec4(vWorldPosition, 1.0);
		vec3 sc = coord.xyz / coord.w;
		if (sc.x >= 0.0 && sc.x <= 1.0 && sc.y >= 0.0 && sc.y <= 1.0 && sc.z <= 1.0) {
			visibility = texture(uShadowMap, vec3(sc.xy, sc.z - 0.002));
		}
	}

	gl_FragColor = vec4(vColor * alpha * vFade * visibility * uIntensity, 1.0);
}
`;

export const particles_vert = `attribute vec4 aSeed;

uniform float uTime;
uniform vec3 uLightPosition;
uniform vec3 uLightDirection;
uniform vec3 uBeamUp;
uniform vec3 uBeamRight;
uniform float uSinOuter;

uniform vec3 uColorCore;
uniform vec3 uColorTop;
uniform vec3 uColorBottom;

uniform float uLength;
uniform float uSpeed;
uniform float uSize;
uniform float uFocusDistance;
uniform float uFocusRange;

varying vec3 vColor;
varying float vFade;
varying vec3 vWorldPosition;
varying float vViewZ;
varying float vBlur;

void main() {

	float speed = uSpeed * (0.5 + aSeed.w);
	float along = mod(aSeed.x * uLength + uTime * speed, uLength);

	float radius = sqrt(aSeed.y);
	float theta = aSeed.z * 6.2831853 + uTime * 0.15 * (aSeed.w - 0.5);
	float coneRadius = (along + 0.5) * uSinOuter * 0.95;
	vec2 disk = vec2(cos(theta), sin(theta)) * radius * coneRadius;

	vec3 worldPos = uLightPosition
		+ uLightDirection * along
		+ uBeamRight * disk.x
		+ uBeamUp * disk.y;

	float signedV = disk.y / max(coneRadius, 0.001);
	vec3 edge = mix(uColorBottom, uColorTop, smoothstep(-1.1, 1.1, signedV));
	vColor = mix(uColorCore, edge, smoothstep(0.15, 0.85, abs(signedV)));

	vFade = smoothstep(0.0, 2.0, along)
		* (1.0 - smoothstep(uLength - 3.0, uLength, along));
	vFade *= (0.4 + 0.6 * aSeed.w) * exp(-along * 0.125);

	vWorldPosition = worldPos;
	vec4 mvPosition = viewMatrix * vec4(worldPos, 1.0);
	vViewZ = mvPosition.z;

	vFade *= smoothstep(1.5, 4.0, -mvPosition.z);

	vBlur = clamp(
		abs(-mvPosition.z - uFocusDistance) / uFocusRange,
		0.0,
		1.0
	);

	vFade /= 1.0 + vBlur * 2.5;

	gl_PointSize = min(
		uSize * (0.6 + 0.8 * aSeed.w) * (30.0 / -mvPosition.z),
		uSize * 4.0
	) * (1.0 + vBlur * 2.5);
	gl_Position = projectionMatrix * mvPosition;
}
`;

export const screen_frag = `

uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform sampler2D tBeam;
uniform vec2 uBeamTexel;
uniform float uBloomStrength;
uniform float uGrainStrength;
uniform float uContrast;
uniform float uTime;

varying vec2 vUv;

float hash(uvec2 v) {
	v = v * 1664525u + 1013904223u;
	v.x += v.y * 1664525u;
	v.y += v.x * 1664525u;
	v ^= v >> 16u;
	v.x += v.y * 1664525u;
	v.y += v.x * 1664525u;
	v ^= v >> 16u;
	return float(v.x) * (1.0 / 4294967296.0);
}

void main() {

	vec3 beam = texture2D(tBeam, vUv).rgb * 0.4;
	beam += texture2D(tBeam, vUv + uBeamTexel * vec2( 0.9,  0.9)).rgb * 0.15;
	beam += texture2D(tBeam, vUv + uBeamTexel * vec2(-0.9,  0.9)).rgb * 0.15;
	beam += texture2D(tBeam, vUv + uBeamTexel * vec2( 0.9, -0.9)).rgb * 0.15;
	beam += texture2D(tBeam, vUv + uBeamTexel * vec2(-0.9, -0.9)).rgb * 0.15;

	vec3 color = texture2D(tScene, vUv).rgb
		+ texture2D(tBloom, vUv).rgb * uBloomStrength
		+ beam;

	gl_FragColor = vec4(color, 1.0);
	#include <tonemapping_fragment>
	#include <colorspace_fragment>

	gl_FragColor.rgb = clamp(
		(gl_FragColor.rgb - 0.5) * uContrast + 0.5,
		0.0,
		1.0
	);

	uvec2 seed = uvec2(gl_FragCoord.xy)
		+ uvec2(mod( 60.0, 1024.0)) * uvec2(7919u, 104729u);
	gl_FragColor.rgb -= vec3(hash(seed)) * uGrainStrength;
}
`;
