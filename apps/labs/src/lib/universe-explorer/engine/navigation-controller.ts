import * as THREE from "three";

export class NavigationController {
  public target = new THREE.Vector3(0, 0, -4);
  public desiredTarget = new THREE.Vector3(0, 0, -4);
  public yaw = 0.08;
  public desiredYaw = 0.08;
  public pitch = 0.14;
  public desiredPitch = 0.14;
  public distance = 36;
  public desiredDistance = 36;

  private keys = new Set<string>();
  private isDragging = false;
  private lastPointer = { x: 0, y: 0 };
  private dragDistance = 0;
  private pinchStartDist = 0;
  private readonly minPitch = -1.25;
  private readonly maxPitch = 1.25;
  private readonly minDistance = 4.5;
  private readonly maxDistance = 95;

  public onPointerDown(e: PointerEvent): void {
    this.isDragging = true;
    this.dragDistance = 0;
    this.lastPointer = { x: e.clientX, y: e.clientY };
  }

  public onPointerMove(e: PointerEvent): void {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointer.x;
    const dy = e.clientY - this.lastPointer.y;
    this.dragDistance += Math.hypot(dx, dy);
    this.lastPointer = { x: e.clientX, y: e.clientY };

    this.desiredYaw -= dx * 0.0055;
    this.desiredPitch = THREE.MathUtils.clamp(
      this.desiredPitch + dy * 0.0045,
      this.minPitch,
      this.maxPitch,
    );
  }

  public onPointerUp(): boolean {
    const wasClick = this.dragDistance < 6;
    this.isDragging = false;
    return wasClick;
  }

  public onWheel(deltaY: number): void {
    this.desiredDistance = THREE.MathUtils.clamp(
      this.desiredDistance + deltaY * 0.025,
      this.minDistance,
      this.maxDistance,
    );
  }

  public onTouchStart(touches: TouchList): void {
    if (touches.length === 2) {
      const a = touches[0];
      const b = touches[1];
      if (a && b) {
        this.pinchStartDist = Math.hypot(
          a.clientX - b.clientX,
          a.clientY - b.clientY,
        );
      }
    }
  }

  public onTouchMove(touches: TouchList): void {
    if (touches.length === 2) {
      const a = touches[0];
      const b = touches[1];
      if (!a || !b) return;
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const delta = this.pinchStartDist - dist;
      this.pinchStartDist = dist;
      this.desiredDistance = THREE.MathUtils.clamp(
        this.desiredDistance + delta * 0.08,
        this.minDistance,
        this.maxDistance,
      );
    }
  }

  public onKeyDown(code: string): void {
    this.keys.add(code);
  }

  public onKeyUp(code: string): void {
    this.keys.delete(code);
  }

  public focusOn(position: [number, number, number], radius: number): void {
    this.desiredTarget.set(position[0], position[1], position[2]);
    this.desiredDistance = Math.max(radius * 3.1, 8.5);
  }

  public enterPortal(position: [number, number, number]): void {
    this.desiredTarget.set(position[0], position[1], position[2]);
    this.desiredDistance = 2.2;
  }

  public resetOverview(): void {
    this.desiredTarget.set(0, 0, -4);
    this.desiredYaw = 0.08;
    this.desiredPitch = 0.14;
    this.desiredDistance = 36;
  }

  public update(
    camera: THREE.PerspectiveCamera,
    dt: number,
    reducedMotion: boolean,
  ): void {
    const moveSpeed = 22 * dt;
    const forward = new THREE.Vector3(
      -Math.sin(this.yaw),
      0,
      -Math.cos(this.yaw),
    );
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) {
      this.desiredTarget.addScaledVector(forward, moveSpeed);
    }
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) {
      this.desiredTarget.addScaledVector(forward, -moveSpeed);
    }
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) {
      this.desiredTarget.addScaledVector(right, -moveSpeed);
    }
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) {
      this.desiredTarget.addScaledVector(right, moveSpeed);
    }
    if (this.keys.has("KeyE")) {
      this.desiredTarget.y += moveSpeed * 0.8;
    }
    if (this.keys.has("KeyQ")) {
      this.desiredTarget.y -= moveSpeed * 0.8;
    }

    const damping = reducedMotion ? 1 : 1 - Math.exp(-6.5 * dt);
    this.target.lerp(this.desiredTarget, damping);
    this.yaw = THREE.MathUtils.lerp(this.yaw, this.desiredYaw, damping);
    this.pitch = THREE.MathUtils.lerp(this.pitch, this.desiredPitch, damping);
    this.distance = THREE.MathUtils.lerp(
      this.distance,
      this.desiredDistance,
      damping,
    );

    const cosPitch = Math.cos(this.pitch);
    camera.position.set(
      this.target.x + this.distance * cosPitch * Math.sin(this.yaw),
      this.target.y + this.distance * Math.sin(this.pitch),
      this.target.z + this.distance * cosPitch * Math.cos(this.yaw),
    );
    camera.lookAt(this.target);
  }
}
