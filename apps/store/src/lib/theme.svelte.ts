const STORAGE_KEY = "mulverse-store-theme";

let isDarkState = $state(false);
let initialized = false;

function readDomTheme(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

export function initStoreTheme(): () => void {
  if (typeof document === "undefined") return () => {};
  isDarkState = readDomTheme();

  if (initialized) return () => {};
  initialized = true;

  const observer = new MutationObserver(() => {
    isDarkState = readDomTheme();
  });
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  return () => {
    observer.disconnect();
    initialized = false;
  };
}

export function getStoreIsDark(): boolean {
  return isDarkState;
}

export function setStoreTheme(dark: boolean): void {
  isDarkState = dark;
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", dark);
  }
  try {
    localStorage.setItem(STORAGE_KEY, dark ? "dark" : "light");
  } catch (error) {
    console.error("Unable to save the store theme preference.", error);
  }
}

export function toggleStoreTheme(): void {
  setStoreTheme(!isDarkState);
}
