/**
 * Synchronizes the browser theme-color meta tag with the active Commerce theme.
 */
export function syncFaviconTheme(dark: boolean): void {
  if (typeof document === "undefined") return;

  const themeMeta = document.querySelector(
    'meta[name="theme-color"]',
  ) as HTMLMetaElement | null;
  if (themeMeta) {
    themeMeta.content = dark ? "#040405" : "#ffffff";
  }
}
