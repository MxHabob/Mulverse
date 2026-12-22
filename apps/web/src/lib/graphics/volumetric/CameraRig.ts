import * as THREE from "three";

export type CameraRigOptions = {
  target?: THREE.Vector3;
  xLimit?: [number, number] | null;
  yLimit?: [number, number] | null;
  zLimit?: [number, number] | null;
  smoothTime?: number;
};

export class CameraRig {
  camera: THREE.PerspectiveCamera;
  target: THREE.Vector3;
  xLimit: [number, number] | null;
  yLimit: [number, number] | null;
  zLimit: [number, number] | null;
  smoothTime: number;
  distanceScale = 1;
  basePosition: THREE.Vector3;
  pointer = { x: 0, y: 0 };
  private onMouseMove: (event: MouseEvent) => void;

  constructor(camera: THREE.PerspectiveCamera, options: CameraRigOptions = {}) {
    this.camera = camera;
    this.target = options.target ?? new THREE.Vector3(0, 0, 0);
    this.xLimit = options.xLimit ?? null;
    this.yLimit = options.yLimit ?? null;
    this.zLimit = options.zLimit ?? null;
    this.smoothTime = options.smoothTime ?? 0.25;
    this.basePosition = camera.position.clone();

    this.onMouseMove = (event: MouseEvent) => {
      this.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      this.pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", this.onMouseMove, { passive: true });
  }

  private mapToLimit(
    pointer: number,
    base: number,
    limit: [number, number] | null,
  ): number {
    if (!limit) return base;
    return pointer >= 0
      ? THREE.MathUtils.lerp(base, limit[1], pointer)
      : THREE.MathUtils.lerp(base, limit[0], -pointer);
  }

  update(delta: number): void {
    const targetX = this.mapToLimit(
      this.pointer.x,
      this.basePosition.x,
      this.xLimit,
    );
    const targetY = this.mapToLimit(
      this.pointer.y,
      this.basePosition.y,
      this.yLimit,
    );
    const targetZ =
      (this.zLimit
        ? THREE.MathUtils.lerp(
            this.zLimit[0],
            this.zLimit[1],
            Math.min(Math.abs(this.pointer.x), 1),
          )
        : this.basePosition.z) * this.distanceScale;

    const lambda = 1 / Math.max(0.01, this.smoothTime);
    this.camera.position.x = THREE.MathUtils.damp(
      this.camera.position.x,
      targetX,
      lambda,
      delta,
    );
    this.camera.position.y = THREE.MathUtils.damp(
      this.camera.position.y,
      targetY,
      lambda,
      delta,
    );
    this.camera.position.z = THREE.MathUtils.damp(
      this.camera.position.z,
      targetZ,
      lambda,
      delta,
    );

    this.camera.lookAt(this.target);
  }

  dispose(): void {
    window.removeEventListener("mousemove", this.onMouseMove);
  }
}
