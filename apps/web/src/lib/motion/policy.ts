export type MotionPolicy = "always" | "never" | "system";

export const APP_MOTION_POLICY: MotionPolicy = "always";

export function applyMotionPolicy(
  policy: MotionPolicy = APP_MOTION_POLICY,
): void {
  if (typeof document === "undefined") return;

  if (policy === "always") {
    document.documentElement.dataset.motion = "always";
  } else if (policy === "never") {
    document.documentElement.dataset.motion = "never";
  } else {
    delete document.documentElement.dataset.motion;
  }
}

export function shouldRunMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (APP_MOTION_POLICY === "always") return true;
  if (APP_MOTION_POLICY === "never") return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
