import { getUniverse } from "./registry.js";
import type { UniverseDefinition, UniverseId } from "./types.js";

/**
 * Resolves a UniverseDefinition into isolated CSS custom properties
 * that bind cleanly to the @mulverse/ui semantic token contract.
 */
export function resolveUniverseCssVars(
  universe: UniverseDefinition,
): Record<string, string> {
  return {
    "--background": universe.colors.dominant60.oklch,
    "--foreground": universe.colors.foreground.oklch,
    "--card": universe.colors.supporting30.oklch,
    "--card-foreground": universe.colors.foreground.oklch,
    "--popover": universe.colors.supporting30.oklch,
    "--popover-foreground": universe.colors.foreground.oklch,
    "--primary": universe.colors.accent10.oklch,
    "--primary-foreground": universe.colors.accentForeground.oklch,
    "--secondary": universe.colors.supporting30.oklch,
    "--secondary-foreground": universe.colors.foreground.oklch,
    "--muted": universe.colors.supporting30.oklch,
    "--border": universe.colors.border,
    "--input": universe.colors.border,
    "--ring": universe.colors.accent10.oklch,
    "--radius-control": universe.geometry.radiusControl,
    "--radius": universe.geometry.radiusCard,
    "--font-sans": `${universe.typography.bodyEn}, ${universe.typography.arabic}`,
    "--font-mono": universe.typography.mono,
    "--duration-fast": universe.motion.durationFast,
    "--duration-normal": universe.motion.durationBase,
    "--duration-slow": universe.motion.durationSlow,
    "--ease-standard": universe.motion.easing,
  };
}

/**
 * Applies a Universe at runtime to `document.documentElement` or a scoped container
 * via `data-universe` + inline CSS variables (for dynamic/custom registered universes).
 */
export function applyUniverse(
  id: UniverseId,
  target: HTMLElement | null = typeof document !== "undefined"
    ? document.documentElement
    : null,
): UniverseDefinition {
  const universe = getUniverse(id);
  if (target) {
    target.setAttribute("data-universe", universe.id);
    if (universe.defaultMode === "dark") {
      target.classList.add("dark");
    } else {
      target.classList.remove("dark");
    }
    const vars = resolveUniverseCssVars(universe);
    for (const [key, value] of Object.entries(vars)) {
      target.style.setProperty(key, value);
    }
  }
  return universe;
}

export function clearUniverse(
  target: HTMLElement | null = typeof document !== "undefined"
    ? document.documentElement
    : null,
): void {
  if (!target) return;
  target.removeAttribute("data-universe");
  const sample = resolveUniverseCssVars(getUniverse("master"));
  for (const key of Object.keys(sample)) {
    target.style.removeProperty(key);
  }
}
