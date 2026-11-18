import { ModeToggle } from "@/components/mode-toggle";
import { LanguageToggle } from "@/components/language-toggle";

export function HeaderPreferences() {
  return (
    <div className="lab-header__preferences">
      <LanguageToggle />
      <ModeToggle className="lab-header__theme" />
    </div>
  );
}
