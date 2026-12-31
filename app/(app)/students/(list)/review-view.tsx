import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { count } from "@/lib/format";
import { getEvidence, type Review } from "@/lib/reviews";
import { getStudent } from "@/lib/student";
import shared from "../../follow-ups/follow-ups.module.css";
import { DecisionChoice } from "./decision";
import { decisionName } from "./decision-name";
import styles from "./students.module.css";

/** Subjects keep their capital letter. */
const inSentence = (reason: string) =>
  /^(Physics|Chemistry|Biology|Maths)/.test(reason) ? reason : reason.charAt(0).toLowerCase() + reason.slice(1);

type Props = { reviews: Review[]; code?: string; fromDashboard: boolean };

export async function ReviewView({ reviews, code, fromDashboard }: Props) {
  const chosen = reviews.find((row) => row.code === code);
  const current = chosen ?? reviews.at(0);
  if (!current)
    return (
      <section className={shared.card}>
        <h2>No students to review</h2>
        <p className={shared.soft}>Students are listed here with the reason, for example repeated absence or a concern they raised.</p>
      </section>
    );
  const student = await getStudent(current.code);
  const evidence = student ? await getEvidence(student, current) : [];
  const waiting = reviews.filter((row) => !row.decision).length;
  const query = fromDashboard ? "&from=dashboard" : "";
  return (
    // A phone shows the list first, then one student at a time.
    <div className={styles.review} data-chosen={chosen ? "" : undefined}>
      <section className={styles.listed} aria-labelledby="listed">
        <h2 id="listed">Review list</h2>
        <p className={shared.soft}>
          {count(reviews.length, "student")} · {waiting === reviews.length ? "each with the reason" : `${waiting} waiting for your decision`}
        </p>
        <ul>
          {reviews.map((row) => (
            <li key={row.id}>
              <Link href={`/students?view=review&student=${row.code}${query}`} aria-current={row === current ? "true" : undefined}>
                <Avatar name={row.name} photo={row.photo} size={36} />
                <span>
                  <strong>{row.name}</strong>
                  <span>{row.reason}</span>
                  <small>{row.from}</small>
                  {row.decision && <small className={styles.decided}>✓ {decisionName[row.decision]}</small>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.evidence} aria-labelledby="why">
        <Link className={styles.toList} href={`/students?view=review${query}`}>
          <span aria-hidden="true">‹</span> Back to Review list
        </Link>
        <header>
          <Avatar name={current.name} photo={current.photo} size={48} />
          <div>
            <p className={styles.name}>{current.name}</p>
            <p>{current.about}</p>
          </div>
          <Link className={styles.open} href={`/students/${current.code}?from=review`}>
            Open full profile
          </Link>
        </header>
        <h2 id="why">Why listed: {inSentence(current.reason)}</h2>
        <table role="table" aria-labelledby="why">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader">Evidence</th>
              <th role="columnheader">Value</th>
              <th role="columnheader">Source and update</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {evidence.map((row) => (
              <tr key={row.label} role="row">
                <td role="cell">{row.label}</td>
                <td role="cell">{row.value}</td>
                <td role="cell">{row.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <DecisionChoice key={current.id} id={current.id} code={current.code} name={current.name} decision={current.decision} on={current.decidedOn} />
      </section>
    </div>
  );
}
