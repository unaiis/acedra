"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { CloseFollowUpButton } from "@/components/close-follow-up";
import { LogContactButton } from "@/components/log-contact";
import type { QueueRow } from "@/lib/dashboard";
import { initials } from "@/lib/format";
import { filters, groups } from "./queue";
import styles from "./today.module.css";

type Props = { name: string; date: string; updated: string; rows: QueueRow[]; hasStudents: boolean };

/** The dashboard on a phone: what is next, and then the whole queue. */
export function Today({ name, date, updated, rows, hasStudents }: Props) {
  const [filter, setFilter] = useState<(typeof filters)[number]["key"]>("all");
  const ordered = groups.flatMap((group) => rows.filter((row) => row.timing === group.key));
  const matching = ordered.filter((row) => filter === "all" || row.kind === filter);
  return (
    <div className={styles.page} data-phone-page>
      <header className={styles.header}>
        <div>
          <h1>Good morning, {name}</h1>
          <p>{date}</p>
        </div>
        <Link href="/profile" aria-label="Your profile">
          <Avatar name={name} photo={null} size={44} />
        </Link>
      </header>
      <p className={hasStudents ? styles.updated : `${styles.updated} ${styles.waiting}`}>{hasStudents ? updated : "No records yet"}</p>
      {!hasStudents ? (
        <NoStudents />
      ) : (
        <>
          {ordered.length > 0 && <NextUp rows={ordered} />}
          <section aria-labelledby="today-queue">
            <h2 id="today-queue">Today’s work queue</h2>
            <p className={styles.small}>One row for each student or test. Overdue first.</p>
            {rows.length > 0 && (
              <div className={styles.filters} role="group" aria-label="Show">
                {filters.map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={key === filter}
                    onClick={(event) => {
                      setFilter(key);
                      event.currentTarget.scrollIntoView({ block: "nearest", inline: "center" });
                    }}
                  >
                    {key === filter && <span aria-hidden="true">✓</span>}
                    {label} ({key === "all" ? rows.length : rows.filter((row) => row.kind === key).length})
                  </button>
                ))}
              </div>
            )}
            {matching.length === 0 && (
              <p className={styles.empty}>{rows.length ? "Nothing here right now." : "Nothing is due. New work appears here by itself."}</p>
            )}
            {groups.map((group) => {
              const inGroup = matching.filter((row) => row.timing === group.key);
              if (!inGroup.length) return null;
              return (
                <div key={group.key} className={styles.group}>
                  <h3>
                    {group.label} ({inGroup.length})
                  </h3>
                  <ul>
                    {inGroup.map((row) => (
                      <li key={`${row.kind}-${row.id}`}>
                        <Card row={row} />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}

const quickView = (row: QueueRow) => `/students/${row.student!.code}?from=dashboard`;

/** The one thing to do with this row. */
function MainAction({ row, className }: { row: QueueRow; className: string }) {
  const named = (label: string) => ({ className, "aria-label": `${label}, ${row.name}`, children: label });
  if (row.closing) return <CloseFollowUpButton item={row.closing} {...named(row.owner === "Me" ? "Close follow-up" : "View")} />;
  if (!row.student) return <Link href={row.action.href} {...named("Ask teacher")} />;
  if (row.guardians?.length)
    return <LogContactButton target={{ student: { ...row.student, batch: row.meta.split(" · ")[1] }, guardians: row.guardians }} {...named("Log contact")} />;
  return <Link href={quickView(row)} {...named("Quick view")} />;
}

function NextUp({ rows }: { rows: QueueRow[] }) {
  const [row] = rows;
  const overdue = rows.filter((item) => item.timing === "overdue").length;
  const today = rows.filter((item) => item.timing === "today").length;
  const later = rows.length - overdue - today;
  const more = row.student && (row.closing || row.guardians?.length);
  const detail = row.detail.slice(row.detail.indexOf(" · ") + 3);
  return (
    <section className={styles.next} aria-label="Next by due date">
      <div className={styles.between}>
        <span className={styles.tag}>Next by due date</span>
        <span className={row.timing === "overdue" ? `${styles.tag} ${styles.tagLate}` : styles.tag}>{row.due}</span>
      </div>
      <p className={styles.who}>
        <Face row={row} size={32} />
        {row.name} · {row.meta}
      </p>
      <div>
        <h2>{row.title}</h2>
        <p className={styles.small}>{detail[0].toUpperCase() + detail.slice(1)}</p>
      </div>
      <div className={styles.actions}>
        <MainAction row={row} className={styles.light} />
        {more && (
          <Link className={styles.glass} href={quickView(row)} aria-label={`Quick view, ${row.name}`}>
            Quick view
          </Link>
        )}
      </div>
      <div className={styles.load} aria-hidden="true">
        {[overdue, today, later].map((part, index) => part > 0 && <span key={index} style={{ flexGrow: part }} data-part={index} />)}
      </div>
      <p className={styles.small}>
        {rows.length} in queue · {overdue} overdue · {today} due today · {later} later
      </p>
    </section>
  );
}

function Card({ row }: { row: QueueRow }) {
  return (
    <article className={styles.card}>
      <div className={styles.top}>
        <Face row={row} size={40} />
        <div>
          <h4>{row.student ? <Link href={quickView(row)}>{row.name}</Link> : row.name}</h4>
          <p className={styles.small}>{row.meta}</p>
        </div>
        <span className={row.timing === "overdue" ? `${styles.due} ${styles.late}` : styles.due}>{row.due}</span>
      </div>
      <div>
        <p className={styles.title}>{row.title}</p>
        <p className={styles.small}>{row.detail}</p>
      </div>
      <div className={styles.between}>
        <p className={styles.small}>Owner: {row.owner}</p>
        <MainAction row={row} className={styles.action} />
      </div>
    </article>
  );
}

/** A unit test is named after its subject, so PH means Physics. */
function Face({ row, size }: { row: QueueRow; size: number }) {
  if (row.student) return <Avatar name={row.name} photo={row.student.photo} size={size} />;
  return (
    <span className={styles.test} style={{ width: size, height: size }} aria-hidden="true">
      {/ Unit /.test(row.name) ? row.name.slice(0, 2).toUpperCase() : initials(row.name)}
    </span>
  );
}

export function NoStudents() {
  const router = useRouter();
  const [checking, startChecking] = useTransition();
  return (
    <section className={styles.message}>
      <span aria-hidden="true">0</span>
      <h2>No students assigned yet</h2>
      <p>Your admin assigns batches. Your students and work will appear here.</p>
      <Button disabled={checking} onClick={() => startChecking(() => router.refresh())}>
        {checking ? "Checking…" : "Check again"}
      </Button>
    </section>
  );
}
