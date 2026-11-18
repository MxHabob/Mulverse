import * as React from "react";
import { m } from "@/lib/paraglide/messages.js";
import styles from "./style.module.css";

type PageLoaderProps = {
  progress: number;
  total: number;
};

export function PageLoader({ progress, total }: PageLoaderProps) {
  const [show, setShow] = React.useState(true);
  const [minTimeElapsed, setMinTimeElapsed] = React.useState(false);
  const visualRef = React.useRef(0);
  const [visualProgress, setVisualProgress] = React.useState(0);

  React.useEffect(() => {
    const timer = setTimeout(() => setMinTimeElapsed(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  React.useEffect(() => {
    let raf: number;

    const animate = () => {
      const diff = progress - visualRef.current;

      if (diff > 0.1) {
        // Lerp toward target, faster when further behind
        visualRef.current += diff * 0.08;
        setVisualProgress(visualRef.current);
        raf = requestAnimationFrame(animate);
      } else {
        // Snap when close enough
        visualRef.current = progress;
        setVisualProgress(progress);
      }
    };

    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [progress]);

  React.useEffect(() => {
    if (minTimeElapsed && progress === 100 && visualProgress >= 99.5) {
      const t = setTimeout(() => setShow(false), 200);
      return () => clearTimeout(t);
    }
  }, [minTimeElapsed, progress, visualProgress]);

  if (!show) {
    return null;
  }

  const isHidden = minTimeElapsed && progress === 100 && visualProgress >= 99.5;
  const loadedCount = Math.min(total, Math.round((visualProgress / 100) * total));

  return (
    <div className={`${styles.overlay} ${isHidden ? styles.hidden : styles.visible}`}>
      <div
        className={styles.counter}
        role="progressbar"
        aria-label={m.lab_loading_archive()}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(visualProgress)}
        aria-valuetext={m.lab_loaded_worlds({ loaded: loadedCount, total })}
      >
        <span aria-hidden="true">{loadedCount}</span>
        <span aria-hidden="true">{total}</span>
      </div>
    </div>
  );
}
