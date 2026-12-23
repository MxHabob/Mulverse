export const STORE_CANONICAL_ORIGIN = "https://store.mulverse.com";
export const STORE_LOGO_IMAGE_PATH = "/brand/mulverse-icon-512.png";

export function stripStoreLocale(pathname: string): string {
  const path = pathname || "/";
  const withoutLocale = path.replace(/^\/(?:ar|en)(?=\/|$)/, "");
  return withoutLocale || "/";
}

export function buildStoreProductUrl(
  origin: string,
  appSlug: string,
  offerId?: string,
): string {
  const rawOrigin = origin.trim();
  let baseOrigin = STORE_CANONICAL_ORIGIN;
  if (rawOrigin) {
    try {
      const parsed = new URL(
        /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(rawOrigin)
          ? rawOrigin
          : `https://${rawOrigin}`,
      );
      baseOrigin = parsed.origin;
    } catch {
      baseOrigin = STORE_CANONICAL_ORIGIN;
    }
  }
  const url = new URL("/catalog", baseOrigin);
  url.searchParams.set("app", appSlug.trim());
  const cleanOffer = offerId?.trim();
  if (cleanOffer) {
    url.searchParams.set("offer", cleanOffer);
  }
  return url.toString();
}

export function resolvePublicShareOrigin(
  pageOrigin?: string,
  browserOrigin?: string,
): string {
  const candidate = pageOrigin?.trim() || browserOrigin?.trim();
  if (!candidate) return STORE_CANONICAL_ORIGIN;
  try {
    return new URL(
      /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)
        ? candidate
        : `https://${candidate}`,
    ).origin;
  } catch {
    return STORE_CANONICAL_ORIGIN;
  }
}

export function buildCanonicalUrl(origin: string, pathname: string): string {
  const cleanOrigin = origin.replace(/\/+$/, "");
  const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  return `${cleanOrigin}${cleanPath}`;
}
