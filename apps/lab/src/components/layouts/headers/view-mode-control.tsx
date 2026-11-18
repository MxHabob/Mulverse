import { SegmentedControl } from "@/components/ui/segmented-control";
import type { SegmentedControlOption } from "@/components/ui/segmented-control";
import { m } from "@/lib/paraglide/messages.js";
import { useLocale } from "@/lib/providers/locale-provider";

export type LabViewMode = "grid" | "list";

type ViewModeControlProps = {
  value: LabViewMode;
  onChange: (mode: LabViewMode) => void;
};

export function ViewModeControl({ value, onChange }: ViewModeControlProps) {
  useLocale();

  const options: SegmentedControlOption<LabViewMode>[] = [
    { value: "grid", label: m.lab_view_grid() },
    { value: "list", label: m.lab_view_list() },
  ];

  return (
    <SegmentedControl
      label={m.lab_archive_view()}
      className="lab-view-switch lab-header__view-control"
      options={options}
      value={value}
      onValueChange={onChange}
    />
  );
}
