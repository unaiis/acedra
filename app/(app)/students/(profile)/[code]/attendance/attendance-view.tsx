"use client";

import { useState } from "react";
import type { getAttendance } from "@/lib/records";
import shared from "../../../../follow-ups/follow-ups.module.css";
import styles from "../records.module.css";
import { ReportRecord, type Reported } from "./report-record";

type Props = Awaited<ReturnType<typeof getAttendance>> & { student: Reported };

export function AttendanceView({ student, updated, periods, records }: Props) {
  const [chosen, setChosen] = useState(0);
  const period = periods[chosen];
  const figures = [
    { label: "Present", value: period.present },
    { label: "Absent", value: period.absent },
    { label: "Leave applied", value: period.leave },
    { label: "Classes held", value: period.held },
  ];
  const shown = period.absences.length;
  return (
    <section className={shared.card}>
      <h2>Attendance and leave</h2>
      <p className={shared.soft}>{updated ? `Entered by class teachers · last update ${updated}` : "Not entered by the class teacher yet"}</p>
      <div className={shared.filters}>
        <div role="group" aria-label="Period">
          {periods.map(({ name }, i) => (
            <button key={name} type="button" aria-pressed={i === chosen} onClick={() => setChosen(i)}>
              {i === chosen && <span aria-hidden="true">✓</span>}
              {name}
            </button>
          ))}
        </div>
      </div>
      <dl className={styles.figures}>
        {figures.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd data-absent={label === "Absent" && value > 0 ? "" : undefined}>{period.held ? value : "Pending"}</dd>
          </div>
        ))}
      </dl>
      {period.boxes && period.held > 0 && (
        <ol className={styles.boxes} aria-label="Classes, oldest first">
          {period.boxes.map(({ label, present }, i) => (
            <li key={i} title={label} className={present ? undefined : styles.absent}>
              <span className="sr-only">{label}</span>
            </li>
          ))}
        </ol>
      )}
      <p className={shared.soft}>
        {period.boxes
          ? period.held > 0 && "One box per class · green filled = present · red outline = absent"
          : `${shown < period.absent ? `Showing the latest ${shown} of ${period.absent} absences. ` : ""}Class boxes appear for periods of up to 30 classes.`}
      </p>
      {shown > 0 ? (
        <table role="table" aria-label={`Absences ${period.inWords}`} className={`${styles.table} ${styles.attendance}`}>
          <thead role="rowgroup">
            <tr role="row">
              {["Date", "Status", "Leave", "Entered by", "Updated"].map((name) => (
                <th key={name} role="columnheader">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {period.absences.map((row) => (
              <tr key={row.id} role="row">
                <td role="cell">{row.date}</td>
                <td role="cell">
                  <span className={styles.late}>Absent</span>
                </td>
                <td role="cell">{row.leave}</td>
                <td role="cell" data-label="Entered by">
                  {row.by}
                </td>
                <td role="cell" data-label="Updated">
                  {row.updated}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        period.held > 0 && period.absent === 0 && <p className={styles.empty}>No absences {period.inWords}</p>
      )}
      <div className={styles.foot}>
        <p>Attendance is read-only for you. If a record is wrong, report it and the class teacher decides.</p>
        {records.length > 0 && <ReportRecord student={student} records={records} />}
      </div>
    </section>
  );
}
