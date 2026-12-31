import styles from "./[code]/profile.module.css";

export default function Loading() {
  return (
    <div className={styles.page}>
      <p className={styles.kicker} role="status">
        Opening the student’s records…
      </p>
      <div className={`${styles.header} ${styles.wait}`} aria-hidden="true" />
      <div className={styles.facts} aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`${styles.card} ${styles.wait}`} />
        ))}
      </div>
    </div>
  );
}
