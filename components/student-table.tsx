import Link from "next/link";
import type { StudentRow } from "@/lib/students";
import { Avatar } from "./avatar";
import styles from "./student-table.module.css";

type Props = { rows: StudentRow[]; month: string; label: string; query?: string };

/** The whole row opens the profile. `query` tells the profile where Back goes. */
export function StudentTable({ rows, month, label, query = "" }: Props) {
  return (
    <table role="table" aria-label={label} className={styles.table}>
      <thead role="rowgroup">
        <tr role="row">
          {["Student", "Batch", `Attendance · ${month}`, "Latest weekly test", "Last parent contact", "Open follow-ups", "Status"].map((name) => (
            <th key={name} role="columnheader">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map((row) => (
          <tr key={row.code} role="row">
            <td role="cell" className={styles.student}>
              <Avatar name={row.name} photo={row.photo} size={36} />
              <div>
                <Link href={`/students/${row.code}${query}`}>{row.name}</Link>
                <span>
                  {row.code}
                  <span className={styles.phone}>
                    {" "}
                    · {row.batch} · Roll {row.roll}
                  </span>
                </span>
              </div>
            </td>
            <td role="cell" className={styles.wide}>
              {row.batch}
            </td>
            <td role="cell" className={styles.fact} data-label="Attendance">
              {row.attendance}
            </td>
            <td role="cell" className={styles.fact} data-label="Weekly test">
              <strong>{row.test.value}</strong>
              <span>{row.test.note}</span>
            </td>
            <td role="cell" className={styles.fact} data-label="Parent contact">
              <strong>{row.contact.value}</strong>
              <span>{row.contact.note}</span>
            </td>
            <td role="cell" className={styles.fact} data-label="Follow-ups">
              {row.open}
            </td>
            <td role="cell" className={styles.status}>
              {row.status ? <em className={styles[row.status.tone]}>{row.status.text}</em> : <span>Nothing open</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
