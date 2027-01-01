"use client";

import { useId, useState } from "react";
import { addObservation, undoObservation } from "@/app/actions/records";
import { Chips, invalid, Problem } from "@/components/follow-up-form";
import { useToast } from "@/components/toast";
import { useSave } from "@/components/use-save";
import buttons from "@/components/button.module.css";
import form from "@/components/follow-up-form.module.css";
import shared from "../../../../follow-ups/follow-ups.module.css";
import profile from "../profile.module.css";
import styles from "../records.module.css";

const categories = [
  { value: "academic", label: "Academic" },
  { value: "behaviour", label: "Behaviour" },
  { value: "well_being", label: "Well-being" },
];
const nameOf = (category: string) => categories.find(({ value }) => value === category)?.label ?? "Note";
type Props = { student: { code: string; name: string }; notes: { id: string; category: string; note: string; by: string }[] };

export function ObservationsView({ student, notes }: Props) {
  const [chosen, setChosen] = useState("all");
  const [round, setRound] = useState(0);
  const toast = useToast();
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
        <AddForm
          key={round}
          code={student.code}
          onSaved={(id) => {
            // Show the new note, whatever was filtered before.
            setChosen("all");
            setRound(round + 1);
            toast({
              title: "Observation saved",
              detail: `Added to ${student.name}’s profile`,
              undo: () => undoObservation(id),
              undone: "Observation removed",
              undoneDetail: student.name,
            });
          }}
        />
      </section>
    </div>
  );
}

function AddForm({ code, onSaved }: { code: string; onSaved: (id: string) => void }) {
  const id = useId();
  const { props, saving, errors } = useSave(addObservation, "observation", (result) => onSaved(result.id));
  return (
    <form {...props} className={`${form.form} ${styles.add}`}>
      <input type="hidden" name="student" value={code} />
      <Chips name="category" label="What is this note about?" errors={errors} id={id} start="well_being" items={categories} />
      <div className={form.field}>
        <label htmlFor={`${id}-n`}>Note</label>
        <textarea
          id={`${id}-n`}
          name="observation"
          rows={4}
          maxLength={2000}
          placeholder="Write what you saw or heard"
          required
          {...invalid(errors, "observation", id)}
        />
        <Problem errors={errors} name="observation" id={id} />
      </div>
      <div role="alert">
        <Problem errors={errors} name="form" id={id} />
      </div>
      <button type="submit" className={`${buttons.button} ${buttons.main}`} disabled={saving}>
        {saving ? "Saving…" : "Save observation"}
      </button>
      <p className={shared.soft}>Saved with today’s date to this profile, on web and mobile.</p>
    </form>
  );
}
