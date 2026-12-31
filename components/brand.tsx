import { LogoMark } from "./logo-mark";
import styles from "./brand.module.css";

export function Brand() {
  return (
    <div className={styles.brand}>
      <LogoMark />
      <div>
        <p className={styles.name}>Acedra</p>
        <p className={styles.note}>Mentor Workspace</p>
      </div>
    </div>
  );
}
