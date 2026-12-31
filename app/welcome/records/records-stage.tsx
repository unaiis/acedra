"use client";

import { Avatar } from "@/components/avatar";
import type { SampleRecord } from "@/lib/onboarding";
import { StageTop } from "../stage-top";
import { useStages } from "../use-stages";
import styles from "../welcome.module.css";

const sources = [
  { who: "Class teachers", what: "Attendance" },
  { who: "Subject teachers", what: "Test marks" },
  { who: "You", what: "Notes and calls" },
];

export function RecordsStage({ record }: { record: SampleRecord }) {
  // Each record leaves its source first and lands in the student's record 600 ms later.
  const [stage, ref] = useStages([700, 1300, 1900, 2500]);
  const arrived = Math.max(0, stage - 1);

  return (
    <>
      <StageTop
        title="One record per student"
        detail="Every figure shows its source and date"
        pill={arrived ? `${arrived} of ${record.rows.length} arrived` : "Arriving…"}
      />
      <div ref={ref} className={styles.middle}>
        <ul className={styles.sources}>
          {sources.map((source, index) => (
            <li key={source.who} data-sending={stage > index || undefined}>
              <p className={styles.who}>{source.who}</p>
              <p>{source.what}</p>
            </li>
          ))}
        </ul>
        <section className={styles.record}>
          <div className={styles.student}>
            <Avatar name={record.name} photo={record.photo} size={52} />
            <div>
              <h3>{record.name}</h3>
              <p>
                {record.code} · {record.batch} · Sample student
              </p>
            </div>
          </div>
          <dl>
            {record.rows.map((row, index) => {
              const here = index < arrived;
              return (
                <div key={row.label} data-here={here || undefined}>
                  <dt>
                    {row.label}
                    <span>{here ? row.source : "Not received yet"}</span>
                  </dt>
                  <dd data-pending={!here || row.value === null || undefined}>{(here && row.value) || "Pending"}</dd>
                </div>
              );
            })}
          </dl>
          <p>A result that has not arrived shows Pending, never 0.</p>
        </section>
      </div>
    </>
  );
}
