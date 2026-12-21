import * as THREE from "three";
import type { UniverseExplorerEntry } from "../registry/universe-registry";
import { createHaloMaterial, createOrbMaterial } from "../shaders/orb-shaders";

export type LivingOrbNode = {
  entry: UniverseExplorerEntry;
  group: THREE.Group;
  coreMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  haloMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  particles: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  hitMesh: THREE.Mesh;
  hoverTarget: number;
  selectedTarget: number;
};

export class OrbEngine {
  public readonly nodes: LivingOrbNode[] = [];
  public readonly hitMeshes: THREE.Object3D[] = [];
  private readonly sharedCoreGeo: THREE.BufferGeometry;
  private readonly sharedHaloGeo: THREE.BufferGeometry;
  private readonly sharedHitGeo: THREE.BufferGeometry;
  private readonly frustum = new THREE.Frustum();
  private readonly projMatrix = new THREE.Matrix4();

  constructor(entries: readonly UniverseExplorerEntry[], parent: THREE.Scene) {
    this.sharedCoreGeo = new THREE.IcosahedronGeometry(1, 5);
    this.sharedHaloGeo = new THREE.SphereGeometry(1.24, 32, 32);
    this.sharedHitGeo = new THREE.SphereGeometry(1.3, 12, 12);

    for (const entry of entries) {
      const group = new THREE.Group();
      group.position.set(
        entry.position[0],
        entry.position[1],
        entry.position[2],
      );

      const coreMat = createOrbMaterial(entry.orb);
      const coreMesh = new THREE.Mesh(this.sharedCoreGeo, coreMat);
      coreMesh.scale.setScalar(entry.radius);
      coreMesh.userData.universeId = entry.id;

      const haloMat = createHaloMaterial(entry.orb.palette.glow);
      const haloMesh = new THREE.Mesh(this.sharedHaloGeo, haloMat);
      haloMesh.scale.setScalar(entry.radius);

      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(this.sharedHitGeo, hitMat);
      hitMesh.scale.setScalar(entry.radius);
      hitMesh.userData.universeId = entry.id;

      const particles = this.createOrbitalParticles(entry);

      group.add(coreMesh, haloMesh, particles, hitMesh);
      parent.add(group);

      this.hitMeshes.push(hitMesh);
      this.nodes.push({
        entry,
        group,
        coreMesh,
        haloMesh,
        particles,
        hitMesh,
        hoverTarget: 0,
        selectedTarget: 0,
      });
    }
  }

  private createOrbitalParticles(
    entry: UniverseExplorerEntry,
  ): THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial> {
    const count = entry.orb.particles.count;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const orbitR = entry.orb.particles.orbitRadius;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const r = orbitR + (Math.random() - 0.5) * 1.4;
      pos[i * 3] = Math.cos(angle) * r;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 1.8;
      pos[i * 3 + 2] = Math.sin(angle) * r;
    }

    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: entry.orb.palette.glow,
      size: 0.09,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
  }

  public update(
    time: number,
    dt: number,
    camera: THREE.PerspectiveCamera,
    hoveredId: string | null,
    selectedId: string | null,
    reducedMotion: boolean,
  ): void {
    this.projMatrix.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    this.frustum.setFromProjectionMatrix(this.projMatrix);

    for (const node of this.nodes) {
      const isHovered = node.entry.id === hoveredId ? 1 : 0;
      const isSelected = node.entry.id === selectedId ? 1 : 0;
      node.hoverTarget = THREE.MathUtils.lerp(
        node.hoverTarget,
        isHovered,
        0.14,
      );
      node.selectedTarget = THREE.MathUtils.lerp(
        node.selectedTarget,
        isSelected,
        0.12,
      );

      const dist = camera.position.distanceTo(node.group.position);
      const inFrustum = this.frustum.intersectsObject(node.coreMesh);

      // LOD & animation throttling for distant or off-screen orbs
      node.coreMesh.material.uniforms.uDetail.value = dist < 48 ? 1.0 : 0.0;
      node.coreMesh.material.uniforms.uHover.value = node.hoverTarget;
      node.coreMesh.material.uniforms.uSelected.value = node.selectedTarget;
      node.haloMesh.material.uniforms.uHover.value = node.hoverTarget;
      node.haloMesh.material.uniforms.uSelected.value = node.selectedTarget;

      if (!reducedMotion && (inFrustum || dist < 60)) {
        node.coreMesh.material.uniforms.uTime.value = time;
        node.coreMesh.rotation.y += dt * 0.08 * node.entry.orb.distortion.speed;
        if (dist < 52) {
          node.particles.rotation.y +=
            dt * node.entry.orb.particles.speed * 0.45;
          node.particles.rotation.x = Math.sin(time * 0.2) * 0.12;
        }
      }

      const scaleBoost =
        1 + node.hoverTarget * 0.06 + node.selectedTarget * 0.08;
      node.group.scale.setScalar(scaleBoost);
    }
  }

  public dispose(): void {
    this.sharedCoreGeo.dispose();
    this.sharedHaloGeo.dispose();
    this.sharedHitGeo.dispose();
    for (const node of this.nodes) {
      node.coreMesh.material.dispose();
      node.haloMesh.material.dispose();
      node.particles.geometry.dispose();
      node.particles.material.dispose();
      (node.hitMesh.material as THREE.Material).dispose();
    }
  }
}
