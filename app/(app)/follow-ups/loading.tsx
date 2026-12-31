import styles from "./follow-ups.module.css";

export default function Loading() {
  return (
    <div className={styles.page}>
      <h1>Follow-ups</h1>
      <p className={styles.card} role="status">
        Getting your follow-ups…
      </p>
    </div>
  );
}
