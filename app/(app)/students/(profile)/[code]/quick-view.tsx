"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AddObservation } from "@/components/add-observation";
import { Avatar } from "@/components/avatar";
import type { FormStudent } from "@/components/follow-up-form";
import { LogContactButton, LogContactProvider } from "@/components/log-contact";
import { NewFollowUp } from "@/components/new-follow-up";
import type { FormOptions } from "@/lib/follow-ups";
import type { QuickViewData } from "@/lib/quick-view";
import { addRecent } from "../../recent";
import { usePlace } from "./tabs";
import styles from "../../phone.module.css";

type Props = { student: FormStudent & { roll: number }; data: QuickViewData; options: FormOptions };

/** The student's page on a phone. Charts, tabs and reports stay on the web. */
export function QuickView({ student, data, options }: Props) {
  const { why, attendance, facts, followUps, lastContact, nextUpdate, guardians, observation, me } = data;
  const place = usePlace();
  useEffect(() => addRecent(me, student.code), [me, student.code]);
  return (
    <div className={styles.page} data-phone-page>
      <header className={styles.bar}>
        <Link href={place.href} aria-label={`Back to ${place.name === "dashboard" ? "Today" : place.name}`}>
          <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 1L1 7l6 6" />
          </svg>
        </Link>
        <p>Student quick view</p>
      </header>
      <section className={styles.panel} aria-label="Why listed">
        <div className={styles.who}>
          <Avatar name={student.name} photo={student.photo} size={56} />
          <div>
            <h1>{student.name}</h1>
            <p>
              {student.code} · {student.batch} · Roll {student.roll}
            </p>
          </div>
        </div>
        <p className={styles.tag}>{why.tag}</p>
        <div>
          <h2>{why.title}</h2>
          <p>{why.note}</p>
        </div>
        {attendance.boxes.length > 0 && (
          <div className={styles.boxes} aria-hidden="true">
            {attendance.boxes.map((present, index) => (
              <span key={index} data-present={present} />
            ))}
          </div>
        )}
        <p>{attendance.text}</p>
      </section>
      <LogContactProvider options={options}>
        <div className={styles.actions}>
          <AddObservation student={student}>
            <Line path="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            Note
          </AddObservation>
          <NewFollowUp student={student} options={options} stay>
            <Line path="M12 5v14M5 12h14" />
            Follow-up
          </NewFollowUp>
          {guardians.length > 0 && (
            <LogContactButton target={{ student, guardians }}>
              <Line path="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
              Contact parent
            </LogContactButton>
          )}
        </div>
      </LogContactProvider>
      <dl className={styles.facts}>
        {facts.map((fact) => (
          <div key={fact.label} className={styles.card}>
            <dt>{fact.label}</dt>
            <dd>
              <strong>{fact.value}</strong>
              <span>{fact.note}</span>
            </dd>
          </div>
        ))}
      </dl>
      <section className={styles.card}>
        <h2 className={styles.label}>Open follow-ups · {followUps.length}</h2>
        {(followUps.length ? followUps : [{ id: "", title: "No open follow-ups", note: "Add one with the button above" }]).map((row) => (
          <div key={row.id}>
            <p className={styles.title}>{row.title}</p>
            <p>{row.note}</p>
          </div>
        ))}
      </section>
      <section className={styles.card}>
        <h2 className={styles.label}>Parent contact</h2>
        <dl className={styles.cycle}>
          <div>
            <dt>Last contact</dt>
            <dd>{lastContact}</dd>
          </div>
          <div>
            <dt>Next update due</dt>
            <dd>{nextUpdate}</dd>
          </div>
        </dl>
        <div className={styles.parents}>
          {guardians.map((row) => (
            <div key={row.id}>
              <p>
                {row.relation} · {row.full_name} · {row.verified ? "Verified" : "Not verified"}
              </p>
              <p>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
                {row.phone_masked}
              </p>
            </div>
          ))}
          {!guardians.length && <p>No parent on record. Ask the office to add one.</p>}
        </div>
      </section>
      <section className={styles.card}>
        <h2 className={styles.label}>Last observation</h2>
        {observation ? (
          <>
            <p className={styles.kind}>{observation.category}</p>
            <p className={styles.text}>{observation.text}</p>
            <p>{observation.by}</p>
          </>
        ) : (
          <div>
            <p className={styles.title}>No observations yet</p>
            <p>Add one with Note above</p>
          </div>
        )}
      </section>
      <p className={styles.note}>Full profile, charts and reports are on the web.</p>
    </div>
  );
}

function Line({ path }: { path: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
