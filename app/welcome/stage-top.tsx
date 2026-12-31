import styles from "./welcome.module.css";

export function StageTop({ title, detail, pill }: { title: string; detail: string; pill: string }) {
  return (
    <div className={styles.top}>
      <div>
        <h2>{title}</h2>
        <p>{detail}</p>
      </div>
      <span className={styles.pill}>{pill}</span>
    </div>
  );
}
