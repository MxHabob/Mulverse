const STORAGE_KEY = "mulverse-store-theme";

let isDarkState = $state(false);
let initialized = false;

function readDomTheme(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

function readPreferredTheme(): boolean {
  try {
    const savedTheme = localStorage.getItem(STORAGE_KEY);
    if (savedTheme === "dark") return true;
    if (savedTheme === "light") return false;
  } catch (error) {
    console.error("Unable to read the saved store theme.", error);
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function initStoreTheme(): () => void {
  if (typeof document === "undefined") return () => {};
  const dark = readPreferredTheme();
  document.documentElement.classList.toggle("dark", dark);
  isDarkState = dark;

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
