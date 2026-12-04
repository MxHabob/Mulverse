/**
 * Synchronizes browser favicons, Apple touch icon, and theme-color meta
 * with the active Mulverse Dashboard theme using the supplied exact icon kit.
 */
export function syncFaviconTheme(dark: boolean): void {
  if (typeof document === 'undefined') return;
  const tone = dark ? 'dark' : 'light';

  const ico = document.getElementById('mulverse-favicon-ico') as HTMLLinkElement | null;
  if (ico) {
    ico.href = dark ? '/brand/icons/favicon.ico' : '/brand/icons/favicon-light.ico';
  }

  const png32 = document.getElementById('mulverse-favicon-32') as HTMLLinkElement | null;
  if (png32) {
    png32.href = `/brand/icons/mulverse-icon-${tone}-32.png`;
  }

  const png16 = document.getElementById('mulverse-favicon-16') as HTMLLinkElement | null;
  if (png16) {
    png16.href = `/brand/icons/mulverse-icon-${tone}-16.png`;
  }

  const apple = document.getElementById('mulverse-apple-icon') as HTMLLinkElement | null;
  if (apple) {
    apple.href = `/brand/icons/mulverse-icon-${tone}-192.png`;
  }

  const themeMeta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
  if (themeMeta) {
    themeMeta.content = dark ? '#040405' : '#ffffff';
  }
}
