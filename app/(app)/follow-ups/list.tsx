"use client";

import { useState } from "react";
import { FollowUpTable, typeName } from "@/components/follow-up-table";
import { count } from "@/lib/format";
import type { FollowUpRow, Status } from "@/lib/follow-ups";
import styles from "./follow-ups.module.css";

const empty: Record<Status, { title: string; body: string }> = {
  open: { title: "No open follow-ups", body: "When you promise something about a student, add it here with New follow-up." },
  completed: { title: "No completed follow-ups", body: "Follow-ups you close with a note are kept here." },
  cancelled: { title: "No cancelled follow-ups", body: "Follow-ups you cancel are kept here with your reason." },
};

export function FollowUpList({ rows, status }: { rows: FollowUpRow[]; status: Status }) {
  const [type, setType] = useState("all");
  const [owner, setOwner] = useState<FollowUpRow["ownerKind"] | "all">("all");
  if (!rows.length)
    return (
      <section className={styles.card}>
        <h2>{empty[status].title}</h2>
        <p className={styles.soft}>{empty[status].body}</p>
      </section>
    );

  const inTime = (timing: FollowUpRow["timing"]) => rows.filter((row) => row.timing === timing).length;
  const summary = [
    inTime("overdue") && `${inTime("overdue")} overdue`,
    inTime("today") && `${inTime("today")} due today`,
    inTime("week") && `${inTime("week")} due this week`,
    inTime("later") && `${inTime("later")} later`,
    inTime("none") && `${inTime("none")} without a date`,
  ].filter(Boolean);
  const types = ["review", "support", "parent_concern", "results", "other"].filter(
    (key) => !["results", "other"].includes(key) || rows.some((row) => row.type === key),
  );
  const owned = (kind: FollowUpRow["ownerKind"]) => rows.filter((row) => row.ownerKind === kind).length;
  const visible = rows.filter((row) => (type === "all" || row.type === type) && (owner === "all" || row.ownerKind === owner));

  return (
    <section className={styles.card}>
      <h2>{count(rows.length, `${status} follow-up`)}</h2>
      {status === "open" && <p className={styles.soft}>{summary.join(" · ")}</p>}
      <div className={styles.filters}>
        <div role="group" aria-label="Type">
          <Chip on={type === "all"} onClick={() => setType("all")}>
            All types
          </Chip>
          {types.map((key) => (
            <Chip key={key} on={type === key} onClick={() => setType(key)}>
              {typeName[key]}
            </Chip>
          ))}
        </div>
        <div role="group" aria-label="Owner">
          <Chip on={owner === "all"} onClick={() => setOwner("all")}>
            All owners
          </Chip>
          <Chip on={owner === "me"} onClick={() => setOwner("me")}>
            Me ({owned("me")})
          </Chip>
          <Chip on={owner === "teacher"} onClick={() => setOwner("teacher")}>
            Teachers ({owned("teacher")})
          </Chip>
          {owned("other") > 0 && (
            <Chip on={owner === "other"} onClick={() => setOwner("other")}>
              Academic Head ({owned("other")})
            </Chip>
          )}
        </div>
      </div>
      {visible.length ? (
        <>
          <FollowUpTable rows={visible} label={`${status} follow-ups`} />
          {status === "open" && owned("me") < rows.length && (
            <p className={styles.hint}>Teacher-owned items: check with the teacher, then close them with a note.</p>
          )}
        </>
      ) : (
        <p className={styles.none} role="status">
          No {status} follow-ups match these filters.
        </p>
      )}
    </section>
  );
}

function Chip({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}>
      {on && <span aria-hidden="true">✓</span>}
      {children}
    </button>
  );
}
