import { Avatar } from "./avatar";
import { Icon } from "./icon";
import { CloseFollowUpButton } from "./close-follow-up";
import type { FollowUpRow } from "@/lib/follow-ups";
import Link from "next/link";
import styles from "./follow-up-table.module.css";

export const typeName: Record<string, string> = {
  review: "Review",
  support: "Support",
  parent_concern: "Parent concern",
  results: "Results",
  other: "Other",
};
const statusName = { open: "Open", completed: "Completed", cancelled: "Cancelled" };

/** One list for the Follow-ups page and for one student. Roles are written out so it stays a table when it stacks on a phone. */
export function FollowUpTable({ rows, label, oneStudent = false }: { rows: FollowUpRow[]; label: string; oneStudent?: boolean }) {
  const canClose = rows.some((row) => row.closing);
  return (
    <table role="table" aria-label={label} className={`${styles.table} ${oneStudent ? styles.one : ""} ${canClose ? styles.canClose : ""}`}>
      <thead role="rowgroup">
        <tr role="row">
          {!oneStudent && <th role="columnheader">{rows.some((row) => row.test) ? "Student or test" : "Student"}</th>}
          <th role="columnheader">What needs doing</th>
          <th role="columnheader">Type</th>
          <th role="columnheader">Owner</th>
          <th role="columnheader">Due</th>
          {oneStudent && <th role="columnheader">Status</th>}
          {canClose && (
            <th role="columnheader">
              <span className="sr-only">Action</span>
            </th>
          )}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map((row) => (
          <tr key={row.id} id={row.id} role="row">
            {!oneStudent && (
              <td role="cell" className={styles.student}>
                {row.student && (
                  <Link href={`/students/${row.student.code}/follow-ups?from=follow-ups`}>
                    <Avatar name={row.student.name} photo={row.student.photo} size={36} />
                    <span>
                      <strong>{row.student.name}</strong>
                      <span className={styles.soft}>
                        {row.student.code} · {row.student.batch}
                      </span>
                    </span>
                  </Link>
                )}
                {row.test && (
                  <Link href={`/assessments/${row.test.id}?from=follow-ups`}>
                    <span className={styles.testIcon}>
                      <Icon name="document" size={16} />
                    </span>
                    <span>
                      <strong>{row.test.name}</strong>
                      <span className={styles.soft}>{row.test.meta}</span>
                    </span>
                  </Link>
                )}
              </td>
            )}
            <td role="cell" className={styles.what}>
              <strong>{row.title}</strong>
              {row.detail && <span className={styles.soft}>{row.detail}</span>}
              {row.note && <span className={styles.soft}>Note: {row.note}</span>}
            </td>
            <td role="cell">
              <span className={styles.type}>{typeName[row.type]}</span>
            </td>
            <td role="cell">{row.owner}</td>
            <td role="cell">
              <span className={row.status === "open" && row.timing === "overdue" ? styles.late : styles.due}>{row.due}</span>
            </td>
            {oneStudent && (
              <td role="cell">
                <span className={row.status === "completed" ? styles.done : undefined}>{statusName[row.status]}</span>
              </td>
            )}
            {canClose && (
              <td role="cell">
                {row.closing && (
                  <CloseFollowUpButton className={styles.action} item={row.closing} aria-label={`Close follow-up: ${row.title}, ${(row.student ?? row.test)?.name}`}>
                    Close follow-up
                  </CloseFollowUpButton>
                )}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
