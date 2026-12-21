import { Suspense, useState, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import MovingObjects from "./models/moving-objects";
import SceneOne from "./models/scene-one";
import SceneTwo from "./models/scene-two";
import SceneThree from "./models/scene-three";
import SceneFour from "./models/scene-four";
import SingleSheet from "./models/single-sheet";
import Panda from "./models/panda";
import {
  cameraCurve as initialCameraCurve,
  initialCameraPoints,
  SHIFT_X_AMOUNT,
  rotationTargets,
} from "./components/curve";
import { useScrollCurve } from "@/universes/cartoon-reality/experience/hooks/use-scroll-curve";

const WORLD_FORWARD_TRIGGER = 0.92;
const WORLD_BACK_TRIGGER = 0.91;
const SINGLE_FORWARD_TRIGGER = 0.5;
const SINGLE_BACK_TRIGGER = 0.35;

interface SceneProps {
  cameraGroup: React.MutableRefObject<THREE.Group | null>;
  camera: React.MutableRefObject<THREE.PerspectiveCamera | null>;
  scrollProgress: { current: number };
  targetScrollProgress: { current: number };
  lerpFactor: number;
  mousePositionOffset: { current: THREE.Vector2 };
  mouseRotationOffset: { current: THREE.Euler };
  scrollSpeedMultiplier: { current: number };
}

const Scene = ({
  cameraGroup,
  camera,
  scrollProgress,
  targetScrollProgress,
  lerpFactor,
  mousePositionOffset,
  mouseRotationOffset,
  scrollSpeedMultiplier,
}: SceneProps) => {
  const cameraScrollCurve = useScrollCurve({
    initialCurve: initialCameraCurve,
    initialPoints: initialCameraPoints,
    shiftAmount: SHIFT_X_AMOUNT,
  });

  const sceneGroupRef = useRef<THREE.Group>(null);
  const singleSheetRef = useRef<THREE.Group>(null);

  const shiftWorld = (direction = "forward") => {
    if (!sceneGroupRef.current) return;
    const offset =
      direction === "forward"
        ? SHIFT_X_AMOUNT * cameraScrollCurve.loopCounter.current
        : SHIFT_X_AMOUNT * (cameraScrollCurve.loopCounter.current - 1);
    sceneGroupRef.current.position.x = offset;
  };

  const shiftSingleSheet = (direction = "forward") => {
    if (!singleSheetRef.current) return;
    const offset =
      direction === "forward"
        ? SHIFT_X_AMOUNT * cameraScrollCurve.loopCounter.current
        : SHIFT_X_AMOUNT * (cameraScrollCurve.loopCounter.current - 1);
    singleSheetRef.current.position.x = offset;
  };

  const [rotationBufferQuat] = useState(
    new THREE.Quaternion().setFromEuler(rotationTargets[0].rotation),
  );

  const getLerpedRotation = (progress: number) => {
    if (cameraScrollCurve.isTransitionActive.current) {
      const lerpFactor = (progress - 0) / (1 - 0);
      const startQuaternion = new THREE.Quaternion().setFromEuler(
        rotationTargets[rotationTargets.length - 1].rotation,
      );
      const endQuaternion = new THREE.Quaternion().setFromEuler(
        rotationTargets[0].rotation,
      );
      const lerpingQuaternion = new THREE.Quaternion();
      lerpingQuaternion.slerpQuaternions(
        startQuaternion,
        endQuaternion,
        lerpFactor,
      );
      return lerpingQuaternion;
    } else {
      for (let i = 0; i < rotationTargets.length - 1; i++) {
        const start = rotationTargets[i];
        const end = rotationTargets[i + 1];
        if (progress >= start.progress && progress <= end.progress) {
          const lerpFactor =
            (progress - start.progress) / (end.progress - start.progress);
          const startQuaternion = new THREE.Quaternion().setFromEuler(
            start.rotation,
          );
          const endQuaternion = new THREE.Quaternion().setFromEuler(
            end.rotation,
          );
          const lerpingQuaternion = new THREE.Quaternion();
          lerpingQuaternion.slerpQuaternions(
            startQuaternion,
            endQuaternion,
            lerpFactor,
          );
          return lerpingQuaternion;
        }
      }
    }
    return new THREE.Quaternion().setFromEuler(
      rotationTargets[rotationTargets.length - 1].rotation,
    );
  };

  useFrame(() => {
    let newProgress = THREE.MathUtils.lerp(
      scrollProgress.current,
      targetScrollProgress.current,
      lerpFactor,
    );

    if (newProgress >= 1) {
      if (cameraScrollCurve.isTransitionActive.current) {
        cameraScrollCurve.isTransitionActive.current = false;
        cameraScrollCurve.shiftCurvePoints("forward");
        cameraScrollCurve.loopCounter.current++;
      } else {
        cameraScrollCurve.isTransitionActive.current = true;
        cameraScrollCurve.initiateTransitionCurve();
      }
      scrollProgress.current -= 1;
      targetScrollProgress.current -= 1;
      newProgress -= 1;
    } else if (newProgress < 0) {
      if (cameraScrollCurve.isTransitionActive.current) {
        cameraScrollCurve.isTransitionActive.current = false;
        cameraScrollCurve.shiftCurvePoints("backward");
      } else {
        cameraScrollCurve.loopCounter.current--;
        cameraScrollCurve.isTransitionActive.current = true;
        cameraScrollCurve.initiateTransitionCurve();
      }
      scrollProgress.current += 1;
      targetScrollProgress.current += 1;
      newProgress += 1;
    }

    scrollProgress.current = newProgress;

    if (cameraScrollCurve.isTransitionActive.current) {
      scrollSpeedMultiplier.current = newProgress <= 0.95 ? 6 : 1;
    } else {
      scrollSpeedMultiplier.current = 1;
    }

    if (
      newProgress > WORLD_FORWARD_TRIGGER &&
      !cameraScrollCurve.isTransitionActive.current
    ) {
      shiftWorld("forward");
    }
    if (
      newProgress <= WORLD_BACK_TRIGGER &&
      !cameraScrollCurve.isTransitionActive.current
    ) {
      shiftWorld("backward");
    }
    if (
      newProgress >= SINGLE_FORWARD_TRIGGER &&
      !cameraScrollCurve.isTransitionActive.current
    ) {
      shiftSingleSheet("forward");
    }
    if (
      newProgress <= SINGLE_BACK_TRIGGER &&
      !cameraScrollCurve.isTransitionActive.current
    ) {
      shiftSingleSheet("backward");
    }

    const basePoint = cameraScrollCurve.getPointAt(newProgress);

    // console.log(basePoint);

    if (cameraGroup.current) {
      cameraGroup.current.position.x = THREE.MathUtils.lerp(
        cameraGroup.current.position.x,
        basePoint.x,
        0.1,
      );
      cameraGroup.current.position.y = THREE.MathUtils.lerp(
        cameraGroup.current.position.y,
        basePoint.y,
        0.1,
      );
      cameraGroup.current.position.z = THREE.MathUtils.lerp(
        cameraGroup.current.position.z,
        basePoint.z,
        0.1,
      );
    }

    if (camera.current) {
      camera.current.position.x = THREE.MathUtils.lerp(
        camera.current.position.x,
        mousePositionOffset.current.x,
        0.1,
      );
      camera.current.position.y = THREE.MathUtils.lerp(
        camera.current.position.y,
        -mousePositionOffset.current.y,
        0.1,
      );
      camera.current.position.z = 0;
    }

    const targetRotation = getLerpedRotation(newProgress);
    rotationBufferQuat.slerp(targetRotation, 0.05);
    if (cameraGroup.current) {
      cameraGroup.current.quaternion.copy(rotationBufferQuat);
    }

    if (camera.current) {
      camera.current.rotation.x = THREE.MathUtils.lerp(
        camera.current.rotation.x,
        -mouseRotationOffset.current.x,
        0.1,
      );
      camera.current.rotation.y = THREE.MathUtils.lerp(
        camera.current.rotation.y,
        -mouseRotationOffset.current.y,
        0.1,
      );
    }
  });

  return (
    <>
      <Suspense fallback={null}>
        <group ref={sceneGroupRef}>
          <MovingObjects scrollProgress={scrollProgress} />
          <SceneOne />
          <SceneTwo />
          <SceneThree scrollProgress={scrollProgress} />
          <SceneFour />
        </group>

        <Panda
          scrollProgress={scrollProgress}
          cameraScrollCurve={cameraScrollCurve}
        />
        <group ref={singleSheetRef}>
          <SingleSheet scrollProgress={scrollProgress} />
        </group>
      </Suspense>
    </>
  );
};

export default Scene;
