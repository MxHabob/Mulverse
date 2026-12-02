export type MascotBaseMood = "idle" | "curious" | "wink";
export type MascotMood = MascotBaseMood | "happy";

let baseMoodState = $state<MascotBaseMood>("idle");
let reactionState = $state<"happy" | null>(null);
let pulseTimer = 0;

export function getMascotMood(): MascotMood {
  return reactionState ?? baseMoodState;
}

export function setMascotMood(mood: MascotBaseMood): void {
  baseMoodState = mood;
}

export function pulseMascot(durationMs = 620): void {
  reactionState = "happy";
  if (typeof window === "undefined") return;
  window.clearTimeout(pulseTimer);
  pulseTimer = window.setTimeout(() => {
    reactionState = null;
    pulseTimer = 0;
  }, durationMs);
}

export function clearMascotReaction(): void {
  reactionState = null;
  if (typeof window !== "undefined" && pulseTimer) {
    window.clearTimeout(pulseTimer);
    pulseTimer = 0;
  }
}
