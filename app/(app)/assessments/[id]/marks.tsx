"use client";

import { useRef, useState } from "react";
import { Avatar } from "@/components/avatar";
import type { ResultRow } from "@/lib/assessments";
import shared from "../../follow-ups/follow-ups.module.css";
import styles from "../assessments.module.css";

const tone = { Entered: styles.good, Pending: styles.waiting, Missed: styles.neutral };

/** Starts with the students who have open work, and opens to everyone in the same place. */
export function Marks({ rows, first, batch }: { rows: ResultRow[]; first: ResultRow[]; batch: string }) {
  const [all, setAll] = useState(first.length === rows.length);
  const summary = useRef<HTMLParagraphElement>(null);
  const visible = all ? rows : first;
  return (
    <>
      <p ref={summary} tabIndex={-1} className={shared.soft}>
        {all ? `All ${rows.length} of your ${batch} students, A–Z` : `Showing ${visible.length} of your ${rows.length} ${batch} students, A–Z`}
      </p>
      <table role="table" aria-label="Your students in this test" className={`${styles.table} ${styles.marks}`}>
        <thead role="rowgroup">
          <tr role="row">
            {["Student", "Marks", "Status", "Updated"].map((name) => (
              <th key={name} role="columnheader">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {visible.map((row) => (
            <tr key={row.code} role="row">
              <td role="cell" className={styles.student}>
                <Avatar name={row.name} photo={row.photo} size={36} />
                <span>
                  <strong>{row.name}</strong>
                  <span>{row.code}</span>
                </span>
              </td>
              <td role="cell" data-label="Marks">
                {row.marks}
              </td>
              <td role="cell">
                <span className={tone[row.status]}>{row.status}</span>
              </td>
              <td role="cell">{row.updated}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!all && (
        <button
          type="button"
          className={styles.all}
          onClick={() => {
            setAll(true);
            // The button goes away, so the keyboard moves to the line that says what is shown now.
            summary.current?.focus({ preventScroll: true });
          }}
        >
          Show all {rows.length}
        </button>
      )}
    </>
  );
}
