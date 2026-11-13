export const liquidVertexShader = `
	varying vec2 vUv;

	void main() {
		vUv = uv;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
	}
`;

export const liquidFragmentShader = `
	uniform float uTime;
	uniform vec2 uResolution;
	uniform vec4 uTrail[20];
	uniform int uTrailCount;
	uniform float uForce;
	uniform float uRadius;
	uniform float uIntensity;
	uniform float uDistortion;
	uniform vec3 uColor0;
	uniform vec3 uColor1;
	uniform vec3 uColor2;
	uniform vec3 uColor3;

	varying vec2 vUv;

	float hash(vec2 p) {
		p = fract(p * vec2(123.34, 456.21));
		p += dot(p, p + 45.32);
		return fract(p.x * p.y);
	}

	float cross2(vec2 a, vec2 b) {
		return a.x * b.y - a.y * b.x;
	}

	float noise(vec2 p) {
		vec2 i = floor(p);
		vec2 f = fract(p);
		f = f * f * (3.0 - 2.0 * f);

		float a = hash(i);
		float b = hash(i + vec2(1.0, 0.0));
		float c = hash(i + vec2(0.0, 1.0));
		float d = hash(i + vec2(1.0, 1.0));
		return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
	}

	float fbm(vec2 p) {
		float value = 0.0;
		float amplitude = 0.5;
		mat2 rotation = mat2(0.80, -0.60, 0.60, 0.80);

		for (int octave = 0; octave < 3; octave++) {
			value += noise(p) * amplitude;
			p = rotation * p * 2.03 + 11.7;
			amplitude *= 0.5;
		}

		return value;
	}

	vec3 palette(float value) {
		float position = fract(value) * 4.0;
		if (position < 1.0) return mix(uColor0, uColor1, smoothstep(0.0, 1.0, position));
		if (position < 2.0) return mix(uColor1, uColor2, smoothstep(1.0, 2.0, position));
		if (position < 3.0) return mix(uColor2, uColor3, smoothstep(2.0, 3.0, position));
		return mix(uColor3, uColor0, smoothstep(3.0, 4.0, position));
	}

	void main() {
		if (uTrailCount < 2 || uForce < 0.003) discard;

		float aspect = uResolution.x / max(uResolution.y, 1.0);
		vec2 position = (vUv - 0.5) * vec2(aspect, 1.0);
		float density = 0.0;
		float highlight = 0.0;
		float surfaceHeight = 0.0;
		vec2 flow = vec2(0.0);
		vec3 colorSum = vec3(0.0);

		for (int i = 0; i < 19; i++) {
			if (i >= uTrailCount - 1) break;

			vec4 first = uTrail[i];
			vec4 second = uTrail[i + 1];
			vec2 start = (first.xy - 0.5) * vec2(aspect, -1.0);
			vec2 end = (second.xy - 0.5) * vec2(aspect, -1.0);
			vec2 segment = end - start;
			float segmentLengthSquared = dot(segment, segment);
			if (segmentLengthSquared < 0.0000001) continue;
			vec2 tangent = segment * inversesqrt(segmentLengthSquared);
			float curvature = 0.0;
			if (i < uTrailCount - 2) {
				vec2 next = (uTrail[i + 2].xy - second.xy) * vec2(aspect, -1.0);
				if (dot(next, next) > 0.0000001) {
					curvature = cross2(tangent, normalize(next));
				}
			}

			float along = clamp(dot(position - start, segment) / segmentLengthSquared, 0.0, 1.0);
			vec2 closest = start + segment * along;
			vec2 offset = position - closest;
			float distanceToTrail = length(offset);
			float age = mix(first.z, second.z, along);
			if (age > 1.25 || distanceToTrail > uRadius * 0.52) continue;

			float speed = mix(first.w, second.w, along);
			float speedBlend = smoothstep(0.025, 0.8, speed);
			float turbulence = noise(closest * 8.0 + vec2(uTime * 0.08, -uTime * 0.06));
			float baseWidth = uRadius * mix(0.09, 0.4, speedBlend);
			float width = baseWidth * (1.0 + abs(curvature) * 0.55);
			width *= mix(0.72, 1.28, turbulence) * uDistortion;
			width = max(width, 0.0015);

			float edgeWarp = (turbulence - 0.5) * width * 0.62 * uDistortion;
			float edge = max(distanceToTrail + edgeWarp, 0.0) / width;
			float body = exp(-edge * edge * 1.35);
			float fade = exp(-age * 2.1) * (1.0 - smoothstep(0.65, 1.25, age));
			float weight = body * fade * mix(0.65, 1.0, speedBlend);
			float ridge = exp(-abs(edge - 0.78) * 8.0) * fade;
			float wave = sin(edge * 8.0 - uTime * 3.5 + turbulence * 4.0) *
				exp(-edge * 1.8) * weight;
			float phase = along * 0.32 + age * 0.09 + turbulence * 0.48 +
				curvature * 0.12 +
				speedBlend * 0.14 + wave * 0.08;

			density += weight;
			highlight += ridge;
			surfaceHeight += wave;
			vec2 normalToTrail = vec2(-tangent.y, tangent.x);
			flow += (normalize(offset + vec2(0.00001)) +
				normalToTrail * curvature * (1.0 - edge * 0.25)) * weight;
			colorSum += palette(phase) * weight;
		}

		if (density < 0.002) discard;

		vec2 displaced = position + flow * uRadius * 0.18 * uDistortion;
		float fineNoise = fbm(displaced * 18.0 + vec2(uTime * 0.12, -uTime * 0.09));
		vec3 normal = normalize(vec3(flow * 1.8 + vec2(surfaceHeight, -surfaceHeight), 1.0));
		vec3 lightDirection = normalize(vec3(-0.38, 0.72, 0.72));
		float fresnel = pow(1.0 - max(normal.z, 0.0), 2.0);
		float specular = pow(max(dot(reflect(-lightDirection, normal), vec3(0.0, 0.0, 1.0)), 0.0), 20.0);
		vec3 film = colorSum / max(density, 0.0001);
		film = mix(film, palette(fineNoise + surfaceHeight * 0.12), 0.22);
		vec3 color = mix(film, vec3(0.98, 0.99, 1.0),
			clamp(specular * 0.52 + fresnel * 0.16 + highlight * 0.12, 0.0, 0.78));
		float alpha = clamp((1.0 - exp(-density * 0.72)) * uIntensity, 0.0, 0.86);

		gl_FragColor = vec4(color, alpha);
		#include <colorspace_fragment>
	}
`;
