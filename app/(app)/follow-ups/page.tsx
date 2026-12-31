import type { Metadata } from "next";
import Link from "next/link";
import { CloseFollowUpProvider } from "@/components/close-follow-up";
import { NewFollowUp } from "@/components/new-follow-up";
import buttons from "@/components/button.module.css";
import { getFollowUps, getFormOptions, getStudentChoices, type Status } from "@/lib/follow-ups";
import { FollowUpList } from "./list";
import styles from "./follow-ups.module.css";

export const metadata: Metadata = { title: "Follow-ups" };

const views: { key: Status; label: string }[] = [
  { key: "open", label: "Open" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

export default async function FollowUpsPage({ searchParams }: PageProps<"/follow-ups">) {
  const [{ view }, rows, options, choices] = await Promise.all([searchParams, getFollowUps(), getFormOptions(), getStudentChoices()]);
  const current = views.find((item) => item.key === view)?.key ?? "open";
  return (
    <div className={styles.page}>
      <h1>Follow-ups</h1>
      <div className={styles.bar}>
        <nav className={styles.views} aria-label="Follow-ups by status">
          {views.map(({ key, label }) => {
            const number = rows.filter((row) => row.status === key).length;
            return (
              <Link key={key} href={key === "open" ? "/follow-ups" : `/follow-ups?view=${key}`} aria-current={key === current ? "page" : undefined}>
                {label}
                {number > 0 && ` (${number})`}
              </Link>
            );
          })}
        </nav>
        <NewFollowUp options={options} choices={choices} className={`${buttons.button} ${buttons.main}`} />
      </div>
      <CloseFollowUpProvider options={options}>
        <FollowUpList key={current} status={current} rows={rows.filter((row) => row.status === current)} />
      </CloseFollowUpProvider>
    </div>
  );
}
