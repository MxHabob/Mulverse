import { getLocale, locales, setLocale } from "#lib/paraglide/runtime.js";

export type StoreLocale = (typeof locales)[number];
export type StoreDirection = "ltr" | "rtl";
export const STORE_LOCALE_CHANGE_EVENT = "mulverse-store-locale-change";

let activeLocale: StoreLocale | undefined;

export function getStoreLocale(): StoreLocale {
  return activeLocale ?? getLocale();
}

export function getStoreDirection(
  locale: StoreLocale = getStoreLocale(),
): StoreDirection {
  return locale === "ar" ? "rtl" : "ltr";
}

export function getStorePath(pathname: string): string {
  const path = pathname || "/";
  const unlocalized = path.replace(/^\/(?:ar|en)(?=\/|$)/, "");
  return unlocalized || "/";
}

export function getStoreLocaleFromPath(
  pathname: string,
): StoreLocale | undefined {
  const locale = pathname.match(/^\/(ar|en)(?:\/|$)/)?.[1];
  return locale === "ar" || locale === "en" ? locale : undefined;
}

export function getLocalizedStoreHref(
  href: string,
  _locale?: StoreLocale,
): string {
  const suffixIndex = href.search(/[?#]/);
  const pathname = suffixIndex < 0 ? href : href.slice(0, suffixIndex);
  const suffix = suffixIndex < 0 ? "" : href.slice(suffixIndex);

  return pathname.startsWith("/") ? `${getStorePath(pathname)}${suffix}` : href;
}

export function setStoreLocale(locale: StoreLocale): void {
  activeLocale = locale;
  setLocale(locale);

  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
    document.documentElement.dir = getStoreDirection(locale);
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STORE_LOCALE_CHANGE_EVENT));
  }
}
