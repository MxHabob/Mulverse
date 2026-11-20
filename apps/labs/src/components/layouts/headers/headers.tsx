import { m } from "@/lib/paraglide/messages.js";
import { useLocale } from "@/lib/providers/locale-provider";
import { LabBrand } from "@/components/lab-brand";
import { HeaderNavigation } from "./header-navigation";
import { HeaderPreferences } from "./header-preferences";

type HeadersProps = {
  onAboutClick: () => void;
  onContactClick: () => void;
  showBack?: boolean;
};

export function Headers({
  onAboutClick,
  onContactClick,
  showBack = false,
}: HeadersProps) {
  useLocale();

  return (
    <header className={`lab-header${showBack ? " lab-header--about" : ""}`}>
      <LabBrand
        className="lab-header__brand"
        idleExpression="surprised"
        label={m.lab_brand_home()}
      />
      <HeaderNavigation
        onAboutClick={onAboutClick}
        onContactClick={onContactClick}
        showBack={showBack}
      />
      <HeaderPreferences />
    </header>
  );
}
