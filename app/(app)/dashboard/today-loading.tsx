import styles from "./today.module.css";

export function TodayLoading() {
  return (
    <div className={styles.page} data-phone-page>
      <header className={styles.header}>
        <h1>Good morning</h1>
      </header>
      <p className={`${styles.updated} ${styles.waiting}`} role="status">
        Getting the latest records…
      </p>
      <div className={`${styles.next} ${styles.wait}`} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
      {[0, 1].map((i) => (
        <div key={i} className={`${styles.card} ${styles.wait}`} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}
