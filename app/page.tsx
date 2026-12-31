import { Suspense } from "react";
import { connection } from "next/server";
import { LogoMark } from "@/components/logo-mark";
import { createPublicClient } from "@/lib/supabase";
import styles from "./page.module.css";

const day = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

const time = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

async function SampleDay() {
  await connection();
  const { data, error } = await createPublicClient()
    .from("app_info")
    .select("sample_today, data_updated_at, parent_update_weeks")
    .single();

  if (error) {
    console.error("Could not read app_info:", error.message);
    return (
      <div className={styles.card} role="status">
        <span className={styles.chipOverdue}>Not connected</span>
        <p>The sample data did not load. Refresh the page to try again.</p>
      </div>
    );
  }

  return (
    <div className={styles.card}>
      <span className={styles.chipDone}>Connected</span>
      <dl className={styles.facts}>
        <div>
          <dt>Sample day</dt>
          <dd>{day.format(new Date(`${data.sample_today}T12:00:00+05:30`))}</dd>
        </div>
        <div>
          <dt>Attendance updated</dt>
          <dd>{time.format(new Date(data.data_updated_at))}</dd>
        </div>
        <div>
          <dt>Regular parent updates</dt>
          <dd>Every {data.parent_update_weeks} weeks</dd>
        </div>
      </dl>
    </div>
  );
}

export default function Home() {
  return (
    <main className={styles.page}>
      <div className={styles.brand}>
        <LogoMark />
        <div>
          <p className={styles.brandName}>Acedra</p>
          <p className={styles.brandNote}>Mentor Workspace</p>
        </div>
      </div>

      <section className={styles.panel}>
        <h1>Every mentor knows who needs them today.</h1>
        <p>Attendance, marks, parent calls and follow-ups in one place.</p>
      </section>

      <section aria-labelledby="status">
        <h2 id="status">The app is being built</h2>
        <p className={styles.soft}>This card is read live from the Acedra database.</p>
        <Suspense fallback={<div className={styles.card} role="status">Loading the sample day…</div>}>
          <SampleDay />
        </Suspense>
      </section>

      <p className={styles.soft}>
        Acedra is a portfolio project. All students, parents and results are made up.
      </p>
    </main>
  );
}
