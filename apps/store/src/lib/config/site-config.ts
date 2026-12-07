export const STORE_CANONICAL_ORIGIN = "https://store.mulverse.com";
export const STORE_OG_IMAGE_PATH = "/brand/mulverse-og-wide.png";
export const STORE_LOGO_IMAGE_PATH = "/brand/mulverse-logo.png";

export function buildCanonicalUrl(origin: string, pathname: string): string {
  const cleanOrigin = origin.replace(/\/+$/, "");
  const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  return `${cleanOrigin}${cleanPath}`;
}
