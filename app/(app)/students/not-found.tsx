import { LinkButton } from "@/components/button";
import styles from "./[code]/profile.module.css";

export default function StudentNotFound() {
  return (
    <section className={styles.card}>
      <h1>Page not found</h1>
      <p className={styles.soft}>Check the student number. You can open only the students assigned to you.</p>
      <p className={styles.gap}>
        <LinkButton href="/dashboard">Back to dashboard</LinkButton>
      </p>
    </section>
  );
}
