import { cn } from "@/lib/utils";
import { FlipText } from "@/components/ui/flip-text";

export type SegmentedControlOption<Value extends string> = {
  value: Value;
  label: string;
  count?: number;
};

type SegmentedControlProps<Value extends string> = {
  label: string;
  options: readonly SegmentedControlOption<Value>[];
  value: Value;
  onValueChange: (value: Value) => void;
  className?: string;
};

export function SegmentedControl<Value extends string>({
  label,
  options,
  value,
  onValueChange,
  className,
}: SegmentedControlProps<Value>) {
  return (
    <fieldset className={cn("ui-segmented-control", className)}>
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onValueChange(option.value)}
        >
          <FlipText>{option.label}</FlipText>
          {option.count !== undefined && (
            <span className="ui-segmented-control__count">{option.count}</span>
          )}
        </button>
      ))}
    </fieldset>
  );
}
