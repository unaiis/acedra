import phone from "../phone.module.css";
import styles from "./[code]/profile.module.css";

export default function Loading() {
  return (
    <>
      <div className={`${styles.page} ${phone.web}`}>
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
      <div className={phone.page} data-phone-page>
        <p role="status">Opening the student’s records…</p>
        <div className={`${phone.panel} ${phone.wait}`} aria-hidden="true" />
        <div className={phone.wait} aria-hidden="true" />
      </div>
    </>
  );
}
