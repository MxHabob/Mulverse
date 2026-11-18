import * as React from "react";

type FlipTextProps = {
  children: React.ReactNode;
  className?: string;
  changeKey?: string;
};

type TransitionContent = {
  from: React.ReactNode;
  to: React.ReactNode;
};

const transitionDuration = 450;

export function FlipText({ children, className, changeKey }: FlipTextProps) {
  const previousKey = React.useRef(changeKey);
  const currentChildren = React.useRef(children);
  const timeout = React.useRef<number | undefined>(undefined);
  const [transitionContent, setTransitionContent] = React.useState<TransitionContent | null>(null);

  React.useLayoutEffect(() => {
    if (previousKey.current !== changeKey) {
      previousKey.current = changeKey;
      setTransitionContent({ from: currentChildren.current, to: children });

      if (timeout.current !== undefined) window.clearTimeout(timeout.current);
      timeout.current = window.setTimeout(() => {
        timeout.current = undefined;
        setTransitionContent(null);
      }, transitionDuration);
    }

    currentChildren.current = children;
  }, [changeKey, children]);

  React.useEffect(
    () => () => {
      if (timeout.current !== undefined) window.clearTimeout(timeout.current);
    },
    [],
  );

  const isChanging = transitionContent !== null;
  const frontText = transitionContent ? transitionContent.from : children;
  const backText = transitionContent ? transitionContent.to : children;

  return (
    <span
      className={["lab-flip-text", className, isChanging && "is-changing"].filter(Boolean).join(" ")}
    >
      <span className="lab-flip-text__track">
        <span className="lab-flip-text__face">{frontText}</span>
        <span className="lab-flip-text__face lab-flip-text__face--back" aria-hidden="true">
          {backText}
        </span>
      </span>
    </span>
  );
}
