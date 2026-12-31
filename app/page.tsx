import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { LinkButton } from "@/components/button";
import { DemoButton } from "@/components/demo-button";
import { EmailLink } from "@/components/email-link";
import { createClient } from "@/lib/supabase/server";
import { clock, fullDate } from "@/lib/format";
import styles from "./page.module.css";

async function SampleDay() {
  const { data, error } = await (await createClient())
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
          <dd>{fullDate(data.sample_today)}</dd>
        </div>
        <div>
          <dt>Attendance updated</dt>
          <dd>{clock(data.data_updated_at)}</dd>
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
      <EmailLink />
      <header className={styles.header}>
        <Brand />
        <LinkButton tone="soft" href="/sign-in">
          Sign in
        </LinkButton>
      </header>

      <section className={styles.panel}>
        <h1>Every mentor knows who needs them today.</h1>
        <p>Attendance, marks, parent calls and follow-ups in one place.</p>
        <div className={styles.try}>
          <DemoButton tone="light" />
          <span>No email needed</span>
        </div>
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
