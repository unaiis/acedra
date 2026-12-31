import type { Metadata } from "next";
import { signOut } from "@/app/actions/auth";
import { Brand } from "@/components/brand";
import { SubmitButton } from "@/components/button";
import { DemoLabel } from "@/components/demo-label";
import { dateTime, fullDate, twoDigits } from "@/lib/format";
import { getInfo } from "@/lib/onboarding";
import { requireMentor } from "@/lib/session";
import styles from "./dashboard.module.css";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { supabase, isDemo, person } = await requireMentor();
  const info = await getInfo(supabase);
  const [reviews, followUps, parents, tests] = await Promise.all([
    supabase.from("review_items").select("id").is("decision", null),
    supabase.from("follow_ups").select("due_on").eq("status", "open").not("student_id", "is", null),
    supabase.from("parent_updates").select("status").neq("status", "later"),
    supabase.from("work_queue").select("test_id").eq("kind", "assessment"),
  ]);
  const failed = [reviews, followUps, parents, tests].find((result) => result.error);
  if (failed) throw new Error(`Could not read the dashboard: ${failed.error?.message}`);

  const late = followUps.data!.filter((item) => item.due_on < info.sample_today).length;
  const withStatus = (status: string) => parents.data!.filter((item) => item.status === status).length;
  const cards = [
    { value: reviews.data!.length, name: "Students to review", detail: "Evidence to check today" },
    { value: followUps.data!.length, name: "Follow-ups due", detail: `${late} overdue · ${followUps.data!.length - late} due this week` },
    {
      value: parents.data!.length,
      name: "Parent updates due",
      detail: `${withStatus("overdue")} overdue · ${withStatus("never_contacted")} never contacted`,
    },
    { value: tests.data!.length, name: "Results pending", detail: "Owner: Subject teachers" },
  ];

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Brand />
        <form action={signOut}>
          <SubmitButton tone="soft" busy={isDemo ? "Ending…" : "Signing out…"}>
            {isDemo ? "End demo" : "Sign out"}
          </SubmitButton>
        </form>
      </header>
      {isDemo && (
        <p className={styles.demo}>
          <DemoLabel /> Only you can see your changes. They are deleted after 7 days.
        </p>
      )}
      <div>
        <h1>Good morning, {person.full_name}</h1>
        <p className={styles.soft}>Here’s what needs your attention today · {fullDate(info.sample_today)}</p>
      </div>
      <ul className={styles.cards}>
        {cards.map((card) => (
          <li key={card.name}>
            <p className={styles.value}>{twoDigits(card.value)}</p>
            <h2>{card.name}</h2>
            <p className={styles.soft}>{card.detail}</p>
          </li>
        ))}
      </ul>
      <p className={styles.next}>
        The student map and the work queue are being built next. Records updated {dateTime(info.data_updated_at)}.
      </p>
    </main>
  );
}
