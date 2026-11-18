import { m } from "@/lib/paraglide/messages.js";
import { useLocale } from "@/lib/providers/locale-provider";
import { LabBrand } from "@/components/lab-brand";
import { HeaderNavigation } from "./header-navigation";
import { HeaderPreferences } from "./header-preferences";
import { ViewModeControl } from "./view-mode-control";
import type { LabViewMode } from "./view-mode-control";
export type { LabViewMode } from "./view-mode-control";

type HeadersProps = {
  viewMode: LabViewMode;
  onViewModeChange: (mode: LabViewMode) => void;
  onAboutClick: () => void;
  onContactClick: () => void;
  showViewMode?: boolean;
  showBack?: boolean;
};

export function Headers({
  viewMode,
  onViewModeChange,
  onAboutClick,
  onContactClick,
  showViewMode = true,
  showBack = false,
}: HeadersProps) {
  useLocale();

  return (
    <header className={`lab-header${showViewMode ? "" : " lab-header--about"}`}>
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
      {showViewMode && <ViewModeControl value={viewMode} onChange={onViewModeChange} />}
      <HeaderPreferences />
    </header>
  );
}
