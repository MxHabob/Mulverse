import * as THREE from "three";
import { BeamParticles, VolumetricBeam } from "./objects.js";
import {
  bloomDownsample_frag,
  bloomUpsample_frag,
  fullscreen_vert,
  screen_frag,
} from "./shaders.js";

const RESOLUTION_SCALE = 0.25;
const BLOOM_MIP_COUNT = 6;

export default class BeamCompositor {
  width: number;
  height: number;
  pixelRatio: number;
  threshold = 0.075;
  knee = 0.0;
  radius = 1;
  bloomStrength = 2.5;
  grainStrength = 0.04;
  contrast = 1.2;

  beam: VolumetricBeam;
  beamScene: THREE.Scene;
  particles: BeamParticles;
  particlesFine: BeamParticles;
  particlesMedium: BeamParticles;
  occluderScene: THREE.Scene;
  occluders: Array<{ source: THREE.Mesh; proxy: THREE.Mesh }> = [];
  depthRT: THREE.WebGLRenderTarget;
  beamRT: THREE.WebGLRenderTarget;
  sceneRT: THREE.WebGLRenderTarget;
  bloomMips: THREE.WebGLRenderTarget[] = [];
  postCamera: THREE.OrthographicCamera;
  fsScene!: THREE.Scene;
  fsMesh!: THREE.Mesh;
  bloomPrefilterMaterial!: THREE.ShaderMaterial;
  bloomDownsampleMaterial!: THREE.ShaderMaterial;
  bloomUpsampleMaterial!: THREE.ShaderMaterial;
  screenMaterial!: THREE.ShaderMaterial;
  cameraForward = new THREE.Vector3();

  constructor(
    spotLight: THREE.SpotLight,
    bounds: THREE.Box3,
    {
      width,
      height,
      pixelRatio,
    }: { width: number; height: number; pixelRatio: number },
  ) {
    this.width = width;
    this.height = height;
    this.pixelRatio = pixelRatio;

    this.beam = new VolumetricBeam(spotLight, bounds);
    this.beamScene = new THREE.Scene();
    this.beamScene.add(this.beam.mesh);

    this.particles = new BeamParticles(this.beam, 15, {
      size: 4,
      speed: 0.2,
      intensity: 0.1,
      focusDistance: 16.0,
      focusRange: 0.5,
    });
    this.beamScene.add(this.particles.points);

    this.particlesFine = new BeamParticles(this.beam, 50, {
      size: 1,
      speed: 0.1,
      intensity: 1,
      focusRange: 16.0,
    });

    this.particlesMedium = new BeamParticles(this.beam, 15, {
      size: 2.5,
      speed: 0.15,
      intensity: 0.2,
      focusRange: 0.5,
    });

    this.occluderScene = new THREE.Scene();

    this.depthRT = new THREE.WebGLRenderTarget(
      this.targetWidth(),
      this.targetHeight(),
    );
    this.depthRT.depthTexture = new THREE.DepthTexture(
      this.targetWidth(),
      this.targetHeight(),
    );

    this.beamRT = new THREE.WebGLRenderTarget(
      this.targetWidth(),
      this.targetHeight(),
      { type: THREE.HalfFloatType, depthBuffer: false },
    );

    this.sceneRT = new THREE.WebGLRenderTarget(
      this.fullWidth(),
      this.fullHeight(),
      { type: THREE.HalfFloatType },
    );

    for (let i = 0; i < BLOOM_MIP_COUNT; i += 1) {
      this.bloomMips.push(
        new THREE.WebGLRenderTarget(
          Math.max(1, this.targetWidth() >> i),
          Math.max(1, this.targetHeight() >> i),
          { type: THREE.HalfFloatType, depthBuffer: false },
        ),
      );
    }

    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.createBloomMaterials();
  }

  addOccluder(object: THREE.Object3D): void {
    object.updateWorldMatrix(true, true);
    object.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mesh = child as THREE.Mesh;
      const proxy = new THREE.Mesh(
        mesh.geometry,
        new THREE.MeshBasicMaterial({ color: 0x000000 }),
      );
      proxy.matrixAutoUpdate = false;
      proxy.matrix.copy(mesh.matrixWorld);
      this.occluderScene.add(proxy);
      this.occluders.push({ source: mesh, proxy });
    });
  }

  captureProbe(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    cubeCamera: THREE.CubeCamera,
    hide: THREE.Object3D[] = [],
  ): void {
    const uniforms = this.beam.material.uniforms;
    const depthWasReady = uniforms.uDepthReady.value;
    uniforms.uDepthReady.value = false;

    for (const obj of hide) obj.visible = false;
    scene.add(this.beam.mesh);
    cubeCamera.update(renderer, scene);
    this.beamScene.add(this.beam.mesh);
    for (const obj of hide) obj.visible = true;

    uniforms.uDepthReady.value = depthWasReady;
  }

  update(elapsed: number): void {
    this.beam.update(elapsed);
    this.screenMaterial.uniforms.uTime.value = elapsed;

    for (const { source, proxy } of this.occluders) {
      source.updateWorldMatrix(true, false);
      proxy.matrix.copy(source.matrixWorld);
    }
  }

  render(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ): void {
    const uniforms = this.beam.material.uniforms;
    uniforms.uSceneDepth.value = this.depthRT.depthTexture;
    uniforms.uDepthReady.value = true;
    uniforms.uCameraNear.value = (camera as THREE.PerspectiveCamera).near;
    uniforms.uCameraFar.value = (camera as THREE.PerspectiveCamera).far;
    (uniforms.uCameraForward.value as THREE.Vector3).copy(
      camera.getWorldDirection(this.cameraForward),
    );
    (uniforms.uResolution.value as THREE.Vector2).set(
      this.targetWidth(),
      this.targetHeight(),
    );

    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(this.depthRT);
    renderer.clear();
    renderer.render(this.occluderScene, camera);

    renderer.setRenderTarget(this.beamRT);
    renderer.clear();
    renderer.render(this.beamScene, camera);

    const toneMapping = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(this.sceneRT);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.toneMapping = toneMapping;

    this.fsMesh.material = this.bloomPrefilterMaterial;
    renderer.setRenderTarget(this.bloomMips[0] ?? null);
    renderer.render(this.fsScene, this.postCamera);

    this.fsMesh.material = this.bloomDownsampleMaterial;
    for (let i = 1; i < this.bloomMips.length; i += 1) {
      const prev = this.bloomMips[i - 1];
      const curr = this.bloomMips[i];
      if (!prev || !curr) continue;
      this.bloomDownsampleMaterial.uniforms.tInput.value = prev.texture;
      (
        this.bloomDownsampleMaterial.uniforms.uTexel.value as THREE.Vector2
      ).set(1 / prev.width, 1 / prev.height);
      renderer.setRenderTarget(curr);
      renderer.render(this.fsScene, this.postCamera);
    }

    this.fsMesh.material = this.bloomUpsampleMaterial;
    renderer.autoClear = false;
    for (let i = this.bloomMips.length - 2; i >= 0; i -= 1) {
      const lower = this.bloomMips[i + 1];
      const curr = this.bloomMips[i];
      if (!lower || !curr) continue;
      this.bloomUpsampleMaterial.uniforms.tInput.value = lower.texture;
      (this.bloomUpsampleMaterial.uniforms.uTexel.value as THREE.Vector2).set(
        1 / lower.width,
        1 / lower.height,
      );
      renderer.setRenderTarget(curr);
      renderer.render(this.fsScene, this.postCamera);
    }
    renderer.autoClear = true;

    renderer.setRenderTarget(null);
    renderer.clear();
    this.fsMesh.material = this.screenMaterial;
    renderer.render(this.fsScene, this.postCamera);
  }

  setSize(width: number, height: number, pixelRatio: number): void {
    this.width = width;
    this.height = height;
    this.pixelRatio = pixelRatio;

    const w = this.targetWidth();
    const h = this.targetHeight();
    this.beamRT.setSize(w, h);
    this.depthRT.setSize(w, h);

    if (this.depthRT.depthTexture) {
      this.depthRT.depthTexture.image.width = w;
      this.depthRT.depthTexture.image.height = h;
      this.depthRT.depthTexture.needsUpdate = true;
    }
    (this.screenMaterial.uniforms.uBeamTexel.value as THREE.Vector2).set(
      1 / w,
      1 / h,
    );

    this.sceneRT.setSize(this.fullWidth(), this.fullHeight());
    for (let i = 0; i < this.bloomMips.length; i += 1) {
      this.bloomMips[i]?.setSize(Math.max(1, w >> i), Math.max(1, h >> i));
    }
    (
      this.bloomPrefilterMaterial.uniforms.uTexel.value as THREE.Vector2
    ).set(1 / this.fullWidth(), 1 / this.fullHeight());
  }

  private createBloomMaterials(): void {
    this.fsScene = new THREE.Scene();
    this.fsMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.fsScene.add(this.fsMesh);

    this.bloomPrefilterMaterial = new THREE.ShaderMaterial({
      defines: { PREFILTER: "" },
      uniforms: {
        tInput: { value: this.sceneRT.texture },
        uTexel: {
          value: new THREE.Vector2(
            1 / this.fullWidth(),
            1 / this.fullHeight(),
          ),
        },
        uThreshold: { value: this.threshold },
        uKnee: { value: this.knee },
      },
      vertexShader: fullscreen_vert,
      fragmentShader: bloomDownsample_frag,
      depthTest: false,
      depthWrite: false,
    });

    this.bloomDownsampleMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tInput: { value: null },
        uTexel: { value: new THREE.Vector2() },
      },
      vertexShader: fullscreen_vert,
      fragmentShader: bloomDownsample_frag,
      depthTest: false,
      depthWrite: false,
    });

    this.bloomUpsampleMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tInput: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uRadius: { value: this.radius },
      },
      vertexShader: fullscreen_vert,
      fragmentShader: bloomUpsample_frag,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    this.screenMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: this.sceneRT.texture },
        tBloom: { value: this.bloomMips[0]?.texture ?? null },
        tBeam: { value: this.beamRT.texture },
        uBeamTexel: {
          value: new THREE.Vector2(
            1 / this.targetWidth(),
            1 / this.targetHeight(),
          ),
        },
        uBloomStrength: { value: this.bloomStrength },
        uGrainStrength: { value: this.grainStrength },
        uContrast: { value: this.contrast },
        uTime: { value: 0 },
      },
      vertexShader: fullscreen_vert,
      fragmentShader: screen_frag,
      blending: THREE.NoBlending,
      depthTest: false,
      depthWrite: false,
    });
  }

  private fullWidth(): number {
    return Math.max(1, Math.floor(this.width * this.pixelRatio));
  }

  private fullHeight(): number {
    return Math.max(1, Math.floor(this.height * this.pixelRatio));
  }

  private targetWidth(): number {
    return Math.max(
      1,
      Math.floor(this.width * this.pixelRatio * RESOLUTION_SCALE),
    );
  }

  private targetHeight(): number {
    return Math.max(
      1,
      Math.floor(this.height * this.pixelRatio * RESOLUTION_SCALE),
    );
  }

  dispose(): void {
    this.beam.dispose();
    this.particles.dispose();
    this.particlesFine.dispose();
    this.particlesMedium.dispose();
    for (const { proxy } of this.occluders) {
      (proxy.material as THREE.Material).dispose();
    }
    this.depthRT.depthTexture?.dispose();
    this.depthRT.dispose();
    this.beamRT.dispose();
    this.sceneRT.dispose();
    for (const mip of this.bloomMips) mip.dispose();
    this.fsMesh.geometry.dispose();
    this.bloomPrefilterMaterial.dispose();
    this.bloomDownsampleMaterial.dispose();
    this.bloomUpsampleMaterial.dispose();
    this.screenMaterial.dispose();
  }
}
