import Image from "next/image";
import { Brand } from "@/components/brand";
import preview from "@/public/dashboard-preview.jpg";
import styles from "./account.module.css";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.split}>
      <main className={styles.side}>
        <Brand />
        <div className={styles.content}>{children}</div>
      </main>
      <aside className={styles.stage}>
        <p className={styles.promise}>Every mentor knows who needs them today.</p>
        <p className={styles.detail}>Attendance, marks, parent calls and follow-ups in one place.</p>
        <Image className={styles.preview} src={preview} alt="" sizes="(max-width: 900px) 1px, 1180px" preload />
      </aside>
    </div>
  );
}
