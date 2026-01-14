import styles from "./style.module.css";

export function Frame() {
  return (
    <header className={`frame ${styles.frame}`}>
      <h1 className={styles.frame__title}>Infinite Canvas</h1>
      <a className={styles.frame__back} href="https://tympanus.net/codrops/?p=106679">
        Article
      </a>
      <div className={styles.frame__credits}>
        <span>By </span>
        <a href="https://www.edoardolunardi.dev/">Mulverse</a>
      </div>
    </header>
  );
}
