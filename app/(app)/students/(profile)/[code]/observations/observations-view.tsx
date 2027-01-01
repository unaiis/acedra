"use client";

import { useState } from "react";
import { categories, ObservationForm } from "@/components/add-observation";
import type { FormStudent } from "@/components/follow-up-form";
import shared from "../../../../follow-ups/follow-ups.module.css";
import profile from "../profile.module.css";
import styles from "../records.module.css";

const nameOf = (category: string) => categories.find(({ value }) => value === category)?.label ?? "Note";
type Props = { student: FormStudent; notes: { id: string; category: string; note: string; by: string }[] };

export function ObservationsView({ student, notes }: Props) {
  const [chosen, setChosen] = useState("all");
  const [round, setRound] = useState(0);
  const visible = notes.filter((row) => chosen === "all" || row.category === chosen);
  return (
    <div className={profile.columns}>
      <section className={shared.card} aria-labelledby="notes">
        <h2 id="notes">Observations</h2>
        <p className={shared.soft}>Dated notes by you</p>
        <div className={shared.filters}>
          <div role="group" aria-label="Kind of note">
            {[{ value: "all", label: "All" }, ...categories].map(({ value, label }) => (
              <button key={value} type="button" aria-pressed={value === chosen} onClick={() => setChosen(value)}>
                {value === chosen && <span aria-hidden="true">✓</span>}
                {label}
              </button>
            ))}
          </div>
        </div>
        {visible.length ? (
          <ol className={styles.notes}>
            {visible.map((row) => (
              <li key={row.id}>
                <div>
                  <span className={styles.kind}>{nameOf(row.category)}</span>
                  <span className={shared.soft}>{row.by}</span>
                </div>
                <p>{row.note}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className={styles.empty}>{chosen === "all" ? "No notes yet" : `No ${nameOf(chosen).toLowerCase()} notes yet`}</p>
        )}
      </section>
      <section className={shared.card} aria-labelledby="add">
        <h2 id="add">Add observation</h2>
        <ObservationForm
          key={round}
          className={styles.add}
          student={student}
          onSaved={() => {
            // Show the new note, whatever was filtered before.
            setChosen("all");
            setRound(round + 1);
          }}
        />
      </section>
    </div>
  );
}
