import * as React from "react";
import type { FaceExpression } from "@/components/interactive-face";
import { InteractiveFace } from "@/components/interactive-face";
import { TextScramble } from "@/components/ui/text-scramble";
import { m } from "@/lib/paraglide/messages.js";
import { useLocale } from "@/lib/providers/locale-provider";

type LabBrandProps = {
  href?: string;
  label?: string;
  className?: string;
  idleExpression?: FaceExpression;
};

export function LabBrand({
  href = "/",
  label = m.lab_brand_home(),
  className = "",
  idleExpression = "neutral",
}: LabBrandProps) {
  useLocale();
  const [isEmphasized, setIsEmphasized] = React.useState(false);
  const expression: FaceExpression = isEmphasized ? "happy" : idleExpression;

  return (
    <a
      href={href}
      className={`lab-brand ${className}`.trim()}
      aria-label={label}
      onPointerEnter={() => setIsEmphasized(true)}
      onPointerLeave={() => setIsEmphasized(false)}
      onFocus={() => setIsEmphasized(true)}
      onBlur={() => setIsEmphasized(false)}
    >
      <span className="lab-brand__mark">
        <InteractiveFace expression={expression} className="lab-brand__face" />
        <span className="lab-brand__name" aria-hidden="true">
          <span className="lab-brand__name-inner">
            <TextScramble text="MULVERSE" active={isEmphasized} />
            <span className="lab-brand__slash">:</span>
            <TextScramble text="LABS" active={isEmphasized} />
          </span>
        </span>
      </span>
    </a>
  );
}
