import styles from "./dashboard.module.css";
import { TodayLoading } from "./today-loading";

const seats = Array.from({ length: 12 }, (_, i) => <span key={i} />);

export default function Loading() {
  return (
    <>
      <TodayLoading />
      <div className={styles.page}>
        <header>
          <h1>Good morning</h1>
          <p className={styles.lead} role="status">
            Getting the latest records…
          </p>
        </header>
        <div className={styles.desk} aria-hidden="true">
          <div className={styles.cards}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={styles.cardWait}>
                <span />
                <span />
                <span />
              </div>
            ))}
          </div>
          <div className={styles.map}>
            <p className={styles.mapTitle}>My students map</p>
            <p>Loading your students…</p>
            <div className={styles.zones}>
              {[0, 1, 2].map((i) => (
                <div key={i} className={`${styles.zone} ${styles.zoneWait}`}>
                  {seats}
                </div>
              ))}
            </div>
          </div>
          <div className={`${styles.panel} ${styles.cardWait}`}>
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>
    </>
  );
}
