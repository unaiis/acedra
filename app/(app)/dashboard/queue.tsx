"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { CloseFollowUpButton } from "@/components/close-follow-up";
import { Icon } from "@/components/icon";
import type { QueueRow, Timing } from "@/lib/dashboard";
import { useHighlight } from "./highlight";
import styles from "./dashboard.module.css";

export const filters: { key: QueueRow["kind"] | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "review", label: "Review" },
  { key: "follow_up", label: "Follow-up" },
  { key: "parent_update", label: "Parent update" },
  { key: "assessment", label: "Assessment" },
];
export const groups: { key: Timing; label: string }[] = [
  { key: "overdue", label: "Overdue" },
  { key: "today", label: "Due today" },
  { key: "week", label: "This week" },
  { key: "later", label: "Later" },
];
const firstRows = 5;

export function Queue({ rows }: { rows: QueueRow[] }) {
  const [filter, setFilter] = useState<(typeof filters)[number]["key"]>("all");
  const [expanded, setExpanded] = useState(false);
  const [, setGlow] = useHighlight();
  const matching = rows.filter((row) => filter === "all" || row.kind === filter);
  const ordered = groups.flatMap((group) => matching.filter((row) => row.timing === group.key));
  const visible = expanded ? ordered : ordered.slice(0, firstRows);

  return (
    <section className={styles.queue} aria-labelledby="queue">
      <header className={styles.sectionHead}>
        <span className={styles.sectionIcon}>
          <Icon name="calendar" />
        </span>
        <div>
          <h2 id="queue">Today’s work queue</h2>
          <p>One row per student or test. Cards count every item.</p>
        </div>
        {rows.length > 0 && (
          <div className={styles.filters} role="group" aria-label="Show">
            {filters.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={key === filter}
                onClick={() => {
                  setFilter(key);
                  setExpanded(false);
                }}
              >
                {key === filter && <span aria-hidden="true">✓</span>}
                {label} ({key === "all" ? rows.length : rows.filter((row) => row.kind === key).length})
              </button>
            ))}
          </div>
        )}
      </header>

      {ordered.length === 0 && (
        <p className={styles.empty}>{rows.length ? "Nothing here right now." : "Nothing is due. New work appears here by itself."}</p>
      )}

      {groups.map((group) => {
        const inGroup = visible.filter((row) => row.timing === group.key);
        if (!inGroup.length) return null;
        return (
          <div key={group.key} className={styles.group}>
            <h3>
              {group.label} ({ordered.filter((row) => row.timing === group.key).length})
            </h3>
            <ul>
              {inGroup.map((row) => (
                <li
                  key={row.id}
                  className={styles.row}
                  onPointerEnter={() => setGlow(row.student ? [row.student.code] : [])}
                  onPointerLeave={() => setGlow([])}
                >
                  <div className={styles.rowWho}>
                    {row.student ? (
                      <Avatar name={row.student.name} photo={row.student.photo} size={56} />
                    ) : (
                      <span className={styles.testIcon}>
                        <Icon name="document" />
                      </span>
                    )}
                    <div>
                      <h4>{row.name}</h4>
                      <p className={styles.soft}>{row.meta}</p>
                    </div>
                  </div>
                  <div className={styles.rowWhy}>
                    <p>{row.title}</p>
                    <p className={styles.soft}>{row.detail}</p>
                  </div>
                  <div className={styles.rowDue}>
                    <span className={row.timing === "overdue" ? styles.late : undefined}>{row.due}</span>
                    {row.withTeacher && <span className={styles.soft}>With the teacher</span>}
                  </div>
                  {row.closing ? (
                    <CloseFollowUpButton className={styles.rowAction} item={row.closing} aria-label={`${row.action.label}, ${row.name}`}>
                      {row.action.label}
                    </CloseFollowUpButton>
                  ) : (
                    <Link className={styles.rowAction} href={row.action.href} aria-label={`${row.action.label}, ${row.name}`}>
                      {row.action.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      {ordered.length > visible.length && (
        <button type="button" className={styles.more} onClick={() => setExpanded(true)}>
          View all {ordered.length} items <span aria-hidden="true">›</span>
        </button>
      )}
    </section>
  );
}
