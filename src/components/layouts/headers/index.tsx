import { ModeToggle } from "@/components/mode-toggle";
import styles from "./style.module.css";

export function Headers() {
  return (
    <header className={`frame ${styles.frame}`}>
      <a className={styles.frame__back} href="https://tympanus.net/codrops/?p=106679">
        Article
      </a>
      <ModeToggle/>
      <div className={styles.frame__credits}>
        <span>By </span>
        <a href="https://www.edoardolunardi.dev/">Mulverse</a>
      </div>
    </header>
  );
}
