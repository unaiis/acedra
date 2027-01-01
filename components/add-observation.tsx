"use client";

import { useId, useState } from "react";
import { addObservation, undoObservation } from "@/app/actions/records";
import { Drawer } from "./drawer";
import { Chips, invalid, Problem, StudentCard, type FormStudent } from "./follow-up-form";
import { useToast } from "./toast";
import { useSave } from "./use-save";
import buttons from "./button.module.css";
import form from "./follow-up-form.module.css";

export const categories = [
  { value: "academic", label: "Academic" },
  { value: "behaviour", label: "Behaviour" },
  { value: "well_being", label: "Well-being" },
];

/** `card` shows who the note is about. The student's own page already says it. */
export function ObservationForm({ student, card = false, className = "", onSaved }: { student: FormStudent; card?: boolean; className?: string; onSaved: () => void }) {
  const id = useId();
  const toast = useToast();
  const { props, saving, errors } = useSave(addObservation, "observation", (result) => {
    onSaved();
    toast({
      title: "Observation saved",
      detail: `Added to ${student.name}’s profile`,
      undo: () => undoObservation(result.id),
      undone: "Observation removed",
      undoneDetail: student.name,
    });
  });
  return (
    <form {...props} className={`${form.form} ${className}`}>
      {card ? <StudentCard student={student} /> : <input type="hidden" name="student" value={student.code} />}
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
      <p className={form.hint}>Saved with today’s date to this profile, on web and mobile.</p>
    </form>
  );
}

/** The same form, opened from a button. */
export function AddObservation({ student, children, className }: { student: FormStudent; children: React.ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  // Closing keeps what was typed. Saving starts a new, empty form.
  const [round, setRound] = useState(0);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} title="Add observation">
        <ObservationForm
          key={round}
          student={student}
          card
          onSaved={() => {
            setOpen(false);
            setRound(round + 1);
          }}
        />
      </Drawer>
    </>
  );
}
