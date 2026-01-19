import { useCallback, useRef } from "react";
import * as THREE from "three";

type ShiftDirection = "forward" | "backward";

interface UseScrollCurveParams {
  initialCurve: THREE.CatmullRomCurve3;
  initialPoints: THREE.Vector3[];
  shiftAmount: number;
}

interface UseScrollCurveResult {
  curveRef: React.MutableRefObject<THREE.CatmullRomCurve3>;
  loopCounter: React.MutableRefObject<number>;
  isTransitionActive: React.MutableRefObject<boolean>;
  initiateTransitionCurve: () => void;
  shiftCurvePoints: (direction?: ShiftDirection) => void;
  getPointAt: (t: number) => THREE.Vector3;
}

export const useScrollCurve = ({
  initialCurve,
  initialPoints = [],
  shiftAmount,
}: UseScrollCurveParams): UseScrollCurveResult => {
  const curveRef = useRef<THREE.CatmullRomCurve3>(initialCurve);

  const basePointsRef = useRef<THREE.Vector3[]>(
    initialPoints.map((p) => p.clone())
  );

  const currentPointsRef = useRef<THREE.Vector3[]>([
    ...basePointsRef.current,
  ]);

  const loopCounter = useRef<number>(1);
  const isTransitionActive = useRef<boolean>(false);

  const transitionPointsRef = useRef<THREE.Vector3[]>([
    new THREE.Vector3(),
    new THREE.Vector3(),
  ]);

  const offset = useRef(new THREE.Vector3());

  const updateCurve = (points: THREE.Vector3[]) => {
    currentPointsRef.current = points;
    curveRef.current.points = points;
  };

  const initiateTransitionCurve = useCallback(() => {
    const loopIndex = loopCounter.current;

    transitionPointsRef.current[0]
      .copy(basePointsRef.current[basePointsRef.current.length - 1])
      .add(offset.current.set(shiftAmount * (loopIndex - 1), 0, 0));

    transitionPointsRef.current[1]
      .copy(basePointsRef.current[0])
      .add(offset.current.set(shiftAmount * loopIndex, 0, 0));

    isTransitionActive.current = true;
    updateCurve(transitionPointsRef.current);
  }, [shiftAmount]);

  const shiftCurvePoints = useCallback(
    (direction: ShiftDirection = "forward") => {
      const loopIndex =
        direction === "forward"
          ? loopCounter.current
          : loopCounter.current - 1;

      const shiftedPoints = basePointsRef.current.map((point) =>
        point
          .clone()
          .add(offset.current.set(shiftAmount * loopIndex, 0, 0))
      );

      isTransitionActive.current = false;
      updateCurve(shiftedPoints);
    },
    [shiftAmount]
  );

  const getPointAt = useCallback(
    (t: number) => curveRef.current.getPoint(t),
    []
  );

  return {
    curveRef,
    loopCounter,
    isTransitionActive,
    initiateTransitionCurve,
    shiftCurvePoints,
    getPointAt,
  };
};
