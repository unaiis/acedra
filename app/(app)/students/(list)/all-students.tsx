"use client";

import { useState } from "react";
import { StudentTable } from "@/components/student-table";
import { count } from "@/lib/format";
import type { StudentList } from "@/lib/students";
import shared from "../../follow-ups/follow-ups.module.css";
import styles from "./students.module.css";

const step = 10;

export function AllStudents({ list: { rows, batches, month, updated } }: { list: StudentList }) {
  const [batch, setBatch] = useState<string | null>(null);
  const [shown, setShown] = useState(step);
  if (!rows.length)
    return (
      <section className={shared.card}>
        <h2>No students are assigned to you yet</h2>
        <p className={shared.soft}>Your admin assigns batches to mentors. When they do, your students will appear here.</p>
      </section>
    );
  const inBatch = rows.filter((row) => !batch || row.batch === batch);
  const visible = inBatch.slice(0, shown);
  const choose = (name: string | null) => {
    setBatch(name);
    setShown(step);
  };
  return (
    <section className={shared.card}>
      <h2>{count(rows.length, "assigned student")}</h2>
      <p className={shared.soft}>
        {batches.map(({ name }) => name).join(" · ")}. Every figure shows as of {updated}. Missing results show as Pending.
      </p>
      <div className={shared.filters}>
        <div role="group" aria-label="Batch">
          {[{ name: null, count: 0 }, ...batches].map(({ name, count: size }) => (
            <button key={name ?? "all"} type="button" aria-pressed={batch === name} onClick={() => choose(name)}>
              {batch === name && <span aria-hidden="true">✓</span>}
              {name ? `${name} (${size})` : "All batches"}
            </button>
          ))}
        </div>
      </div>
      <StudentTable rows={visible} month={month} label="Assigned students" />
      <div className={styles.more}>
        <p role="status">
          Showing {visible.length} of {inBatch.length} · students with open work first, then A–Z. Never ranked by marks.
        </p>
        {visible.length < inBatch.length && (
          <button type="button" onClick={() => setShown(shown + step)}>
            Load more
          </button>
        )}
      </div>
    </section>
  );
}
