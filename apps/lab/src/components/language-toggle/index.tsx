import { m } from "@/lib/paraglide/messages.js";
import { FlipText } from "@/components/ui/flip-text";
import { useLocale } from "@/lib/providers/locale-provider";

type LanguageToggleProps = {
  className?: string;
};

export function LanguageToggle({ className }: LanguageToggleProps) {
  const { locale, toggleLocale } = useLocale();
  const targetLocale = locale === "en" ? "ar" : "en";
  const targetLanguage = targetLocale === "ar" ? m.language_arabic() : m.language_english();

  return (
    <button
      className={["lab-language-toggle", className].filter(Boolean).join(" ")}
      type="button"
      aria-label={m.nav_language_switch({ language: targetLanguage })}
      onClick={toggleLocale}
    >
      <FlipText changeKey={locale}>{targetLocale.toUpperCase()}</FlipText>
    </button>
  );
}
