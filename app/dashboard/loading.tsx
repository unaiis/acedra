import styles from "./dashboard.module.css";

export default function Loading() {
  return (
    <main className={styles.page}>
      <p role="status">Getting the latest records…</p>
      <ul className={styles.cards} aria-hidden="true">
        <li className={styles.empty} />
        <li className={styles.empty} />
        <li className={styles.empty} />
        <li className={styles.empty} />
      </ul>
    </main>
  );
}
