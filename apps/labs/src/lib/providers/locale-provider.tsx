import * as React from "react";
import { getLocale, getTextDirection, setLocale } from "@/lib/paraglide/runtime.js";

type Locale = "en" | "ar";

type LocaleContextValue = {
  locale: Locale;
  toggleLocale: () => void;
};

const LocaleContext = React.createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: React.PropsWithChildren) {
  const [locale, setCurrentLocale] = React.useState<Locale>(() => getLocale());

  React.useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = getTextDirection(locale);
  }, [locale]);

  const toggleLocale = React.useCallback(() => {
    const nextLocale: Locale = locale === "en" ? "ar" : "en";
    setLocale(nextLocale);
    setCurrentLocale(nextLocale);
  }, [locale]);

  const value = React.useMemo(() => ({ locale, toggleLocale }), [locale, toggleLocale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = React.useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used within LocaleProvider");
  }
  return context;
}
