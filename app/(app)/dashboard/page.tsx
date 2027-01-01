import type { Metadata } from "next";
import Link from "next/link";
import { fullDate } from "@/lib/format";
import { getDashboard, getFreshnessWithDate, type RecentTest } from "@/lib/dashboard";
import { requireMentor } from "@/lib/session";
import { CloseFollowUpProvider } from "@/components/close-follow-up";
import { Icon } from "@/components/icon";
import { LogContactProvider } from "@/components/log-contact";
import { getFormOptions } from "@/lib/follow-ups";
import { Desk } from "./desk";
import { Queue } from "./queue";
import { Today } from "./today";
import styles from "./dashboard.module.css";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const { person } = await requireMentor();
  const [{ from, tips }, desk, options, updated] = await Promise.all([
    searchParams,
    getDashboard(),
    getFormOptions(),
    getFreshnessWithDate(),
  ]);

  return (
    <CloseFollowUpProvider options={options}>
      {/* A phone shows Today instead. CSS shows one of the two. */}
      <div className={styles.page}>
        <header>
          <h1>Good morning, {person.full_name}</h1>
          <p className={styles.lead}>Here’s what needs your attention today · {fullDate(desk.today)}</p>
        </header>
        <Desk
          batches={desk.batches}
          cards={desk.cards}
          pendingTests={desk.pendingTests}
          startWith={desk.queue.find((row) => row.student)?.student?.code ?? null}
          showTips={from === "welcome" || tips === "1"}
        />
        <Queue rows={desk.queue} />
        <Recent tests={desk.recent} />
      </div>
      <LogContactProvider options={options}>
        <Today
          name={person.full_name}
          date={fullDate(desk.today)}
          updated={updated}
          rows={desk.queue}
          hasStudents={desk.batches.length > 0}
        />
      </LogContactProvider>
    </CloseFollowUpProvider>
  );
}

function Recent({ tests }: { tests: RecentTest[] }) {
  return (
    <section className={styles.recent} aria-labelledby="recent">
      <header className={styles.sectionHead}>
        <span className={styles.sectionIcon}>
          <Icon name="assessments" />
        </span>
        <div>
          <h2 id="recent">Recent assessments</h2>
          <p>Result status by test. Scores are compared only within the same test type.</p>
        </div>
        <p className={styles.period}>Last 7 days</p>
        <Link className={styles.viewAll} href="/assessments?from=dashboard">
          View all <span aria-hidden="true">→</span>
        </Link>
      </header>
      {tests.length === 0 ? (
        <p>No tests were held in the last 7 days.</p>
      ) : (
        <ul className={styles.tests}>
          {tests.map((test) => (
            <li key={test.name}>
              <Link href={test.href}>
                <span className={styles.testTop}>
                  <strong>{test.name}</strong>
                  <span className={styles.type}>{test.type}</span>
                </span>
                <span className={styles.soft}>{test.meta}</span>
                <span className={styles.testStatus}>
                  <span className={test.status === "Complete" ? styles.complete : styles.waiting}>{test.status}</span>
                  <span aria-hidden="true">›</span>
                </span>
                <span className={styles.soft}>{test.note}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
