"use client";

import { useState } from "react";
import Link from "next/link";
import type { TestRow } from "@/lib/assessments";
import shared from "../follow-ups/follow-ups.module.css";
import styles from "./assessments.module.css";

const typeName: Record<string, string> = { weekly: "Weekly", unit: "Unit", mock: "Mock", dpp: "DPP" };

export function TestList({ rows, batches, updated }: { rows: TestRow[]; batches: string[]; updated: string }) {
  const [batch, setBatch] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  if (!rows.length)
    return (
      <section className={shared.card}>
        <h2>No tests yet</h2>
        <p className={shared.soft}>Tests of your batches appear here when the institute adds them.</p>
      </section>
    );
  const visible = rows.filter((row) => (!batch || row.batch === batch) && (!type || row.type === type));
  return (
    <section className={shared.card}>
      <h2>Test results status</h2>
      <p className={shared.soft}>Marks are entered by subject teachers · as of {updated}</p>
      <div className={shared.filters}>
        <div role="group" aria-label="Batch">
          {[null, ...batches].map((name) => (
            <Chip key={name ?? "all"} on={batch === name} onClick={() => setBatch(name)}>
              {name ?? "All batches"}
            </Chip>
          ))}
        </div>
        <div role="group" aria-label="Type of test">
          {[null, ...Object.keys(typeName)].map((key) => (
            <Chip key={key ?? "all"} on={type === key} onClick={() => setType(key)}>
              {key ? typeName[key] : "All types"}
            </Chip>
          ))}
        </div>
      </div>
      {visible.length ? (
        <table role="table" aria-label="Test results status" className={`${styles.table} ${styles.tests}`}>
          <thead role="rowgroup">
            <tr role="row">
              {["Assessment", "Batch", "Date", "Marks entered", "Status", "Entered by"].map((name) => (
                <th key={name} role="columnheader">
                  {name}
                </th>
              ))}
              <th role="columnheader">
                <span className="sr-only">Action</span>
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {visible.map((row) => (
              <tr key={row.id} role="row">
                <td role="cell">
                  <strong>{row.name}</strong>
                  <span>{typeName[row.type] ?? row.type}</span>
                </td>
                <td role="cell">{row.batch}</td>
                <td role="cell">{row.date}</td>
                <td role="cell" data-label="Marks entered">
                  {row.entered}
                </td>
                <td role="cell">
                  <span className={row.status === "Complete" ? styles.good : styles.waiting}>{row.status}</span>
                </td>
                <td role="cell" data-label="Entered by">
                  {row.owner}
                </td>
                <td role="cell" className={styles.action}>
                  <Link href={`/assessments/${row.id}`} aria-label={`Open ${row.name}, ${row.batch}`}>
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className={styles.empty} role="status">
          No {type ? `${typeName[type]} ` : ""}tests{batch ? ` for ${batch}` : ""} yet
        </p>
      )}
      <p className={shared.hint}>Scores are compared only within the same test type. Pending is never shown as 0.</p>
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
