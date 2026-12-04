function motionIsForced(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.dataset.motion === "always"
  );
}

function motionIsDisabled(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.dataset.motion === "never"
  );
}

export function prefersReducedMotion(): boolean {
  return (
    motionIsDisabled() ||
    (!motionIsForced() &&
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true)
  );
}

export function observeReducedMotion(
  onChange: (reduced: boolean) => void,
): () => void {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return () => {};
  }

  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const handleChange = () => onChange(prefersReducedMotion());

  onChange(prefersReducedMotion());
  mediaQuery.addEventListener("change", handleChange);

  return () => mediaQuery.removeEventListener("change", handleChange);
}
