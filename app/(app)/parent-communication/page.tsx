import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { getParentsDue } from "@/lib/parents";
import shared from "../follow-ups/follow-ups.module.css";
import styles from "./parents.module.css";

export const metadata: Metadata = { title: "Parent communication" };

const views = [
  { key: "due", label: "All due", none: "No parent is due an update this week." },
  { key: "overdue", label: "Overdue", none: "No parent update is overdue." },
  { key: "never_contacted", label: "Never contacted", none: "Every parent has been contacted at least once." },
];

export default async function ParentCommunicationPage({ searchParams }: PageProps<"/parent-communication">) {
  const [{ view }, { rows, weeks }] = await Promise.all([searchParams, getParentsDue()]);
  const current = views.find((item) => item.key === view) ?? views[0];
  const inView = (key: string) => rows.filter((row) => key === "due" || row.status === key);
  const visible = inView(current.key);
  return (
    <div className={shared.page}>
      <h1>Parent communication</h1>
      <div className={shared.bar}>
        <nav className={shared.views} aria-label="Parent updates">
          {views.map(({ key, label }) => (
            <Link
              key={key}
              href={key === "due" ? "/parent-communication" : `/parent-communication?view=${key}`}
              aria-current={key === current.key ? "page" : undefined}
            >
              {label}
              {inView(key).length > 0 && ` (${inView(key).length})`}
            </Link>
          ))}
        </nav>
      </div>
      <section className={shared.card} aria-labelledby="updates">
        <h2 id="updates">Regular parent updates</h2>
        <p className={shared.soft}>Every {weeks} weeks by default (institute setting 2–4). Separate from follow-ups.</p>
        {visible.length ? (
          <table role="table" aria-labelledby="updates" className={styles.table}>
            <thead role="rowgroup">
              <tr role="row">
                {["Student", "Last contact", "Verified contact", "Due", "Next step"].map((label) => (
                  <th key={label} role="columnheader">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody role="rowgroup">
              {visible.map((row) => (
                <tr key={row.code} role="row">
                  <td role="cell" className={styles.student}>
                    <Avatar name={row.name} photo={row.photo} size={36} />
                    <div>
                      <strong>{row.name}</strong>
                      <span>
                        {row.code} · {row.batch}
                      </span>
                    </div>
                  </td>
                  <td role="cell" data-label="Last contact">
                    <strong>{row.last}</strong>
                    <span>{row.lastNote}</span>
                  </td>
                  <td role="cell" data-label="Contact">
                    <strong>{row.parent}</strong>
                    <span>{row.verified}</span>
                  </td>
                  <td role="cell">
                    <em className={styles[row.status]}>{row.due}</em>
                  </td>
                  <td role="cell">
                    <Link
                      className={styles.action}
                      href={`/students/${row.code}/parent-communication?from=parent-communication`}
                      aria-label={`Prepare update, ${row.name}`}
                    >
                      Prepare update
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={shared.none}>{current.none}</p>
        )}
        <p className={shared.hint}>Parent numbers stay masked until you open a student. Acedra does not send messages.</p>
      </section>
    </div>
  );
}
