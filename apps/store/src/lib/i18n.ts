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

export function setStoreLocale(locale: StoreLocale): void {
  activeLocale = locale;
  setLocale(locale, { reload: false });

  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
    document.documentElement.dir = getStoreDirection(locale);
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STORE_LOCALE_CHANGE_EVENT));
  }
}
