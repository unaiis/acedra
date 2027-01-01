"use client";

import { useState } from "react";
import type { TestType } from "@/lib/records";
import shared from "../../../../follow-ups/follow-ups.module.css";
import styles from "../records.module.css";

const tone: Record<string, string> = { Complete: styles.good, Missed: styles.neutral, Pending: styles.pending };

export function PerformanceView({ types }: { types: TestType[] }) {
  const [chosen, setChosen] = useState(types[0].type);
  const test = types.find(({ type }) => type === chosen)!;
  const columns = ["Test", "Date", ...test.columns, "Accuracy", "Status"];
  return (
    <section className={shared.card}>
      <header className={styles.head}>
        <div>
          <h2>{test.title}</h2>
          <p className={shared.soft}>{test.about}</p>
        </div>
        <span className={test.good ? styles.good : styles.pending}>{test.tag}</span>
      </header>
      <div className={shared.filters}>
        <div role="group" aria-label="Test type">
          {types.map(({ type, chip }) => (
            <button key={type} type="button" aria-pressed={type === chosen} onClick={() => setChosen(type)}>
              {type === chosen && <span aria-hidden="true">✓</span>}
              {chip}
            </button>
          ))}
        </div>
      </div>
      {test.rows.length ? (
        <>
          <div className={styles.chart}>
            <ol className={test.wide ? styles.wide : undefined} aria-label="Marks, oldest first">
              {test.bars.map((bar) => (
                <li key={bar.name}>
                  <span className={styles.mark}>{bar.value}</span>
                  {bar.height > 0 && <span className={bar.latest ? styles.latest : styles.bar} style={{ height: `${bar.height}rem` }} />}
                  <span>{bar.name}</span>
                </li>
              ))}
            </ol>
            <div>
              <p className={styles.headline}>{test.headline}</p>
              <p className={shared.soft}>{test.detail}</p>
            </div>
          </div>
          <table role="table" aria-label={`${test.title}, newest first`} className={`${styles.table} ${styles.tests}`} data-columns={columns.length}>
            <thead role="rowgroup">
              <tr role="row">
                {columns.map((name) => (
                  <th key={name} role="columnheader">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody role="rowgroup">
              {test.rows.map((row) => (
                <tr key={row.name} role="row">
                  <td role="cell">{row.name}</td>
                  <td role="cell">{row.date}</td>
                  {row.cells.map((cell, i) => (
                    <td key={test.columns[i]} role="cell" data-label={test.columns[i]}>
                      {cell}
                    </td>
                  ))}
                  <td role="cell" data-label="Accuracy">
                    {row.accuracy}
                  </td>
                  <td role="cell">
                    <span className={tone[row.status]}>{row.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <p className={`${styles.empty} ${styles.tall}`}>{test.empty}</p>
      )}
      <p className={shared.hint}>A trend needs at least 3 results of the same test type. Pending or missing results are never shown as 0.</p>
    </section>
  );
}
