import { useTheme } from "@/lib/providers/theme-provider";
import { FlipText } from "@/components/ui/flip-text";
import { useLocale } from "@/lib/providers/locale-provider";
import { m } from "@/lib/paraglide/messages.js";

type ModeToggleProps = {
  className?: string;
};

export function ModeToggle({ className }: ModeToggleProps) {
  useLocale();
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  return (
    <button
      className={["lab-theme-toggle", className].filter(Boolean).join(" ")}
      type="button"
      aria-label={isDark ? m.nav_switch_to_light_theme() : m.nav_switch_to_dark_theme()}
      aria-pressed={isDark}
      onClick={() => setTheme(isDark ? "light" : "dark")}
    >
      <FlipText changeKey={isDark ? "dark" : "light"}>{isDark ? "W" : "B"}</FlipText>
      <span className="lab-theme-toggle__ring" aria-hidden="true" />
    </button>
  );
}
