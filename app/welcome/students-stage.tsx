"use client";

import { Avatar } from "@/components/avatar";
import { count } from "@/lib/format";
import type { Batch } from "@/lib/onboarding";
import { StageTop } from "./stage-top";
import { useStages } from "./use-stages";
import styles from "./welcome.module.css";

export function StudentsStage({ batches, updated }: { batches: Batch[]; updated: string }) {
  const [stage, ref] = useStages(batches.map((_, index) => 500 + index * 600));
  const arrived = batches.slice(0, stage).reduce((sum, batch) => sum + batch.students.length, 0);

  return (
    <>
      <StageTop
        title="Your desk"
        detail={stage < batches.length ? "Filling with your assigned students" : "Your assigned students, A to Z"}
        pill={count(arrived, "student")}
      />
      <div ref={ref} className={styles.middle}>
        <div className={styles.trays}>
          {batches.map((batch, index) => (
            <section key={batch.name} className={styles.tray} data-here={index < stage || undefined}>
              <h3>{batch.name}</h3>
              <p>{index < stage ? count(batch.students.length, "student") : "Arriving…"}</p>
              <ul>
                {batch.students.map((student, position) => (
                  <li
                    key={student.code}
                    title={student.name}
                    style={
                      {
                        "--from-x": `${((position * 137 + index * 90) % 320) - 160}px`,
                        "--wait": `${position * 25}ms`,
                      } as React.CSSProperties
                    }
                  >
                    <Avatar name={student.name} photo={student.photo} size={42} />
                    <span aria-hidden="true">{student.name.split(" ")[0]}</span>
                    <span className="sr-only">{student.name}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className={styles.source}>Source: institute admin · Updated {updated} · Only students assigned to you</p>
      </div>
    </>
  );
}
