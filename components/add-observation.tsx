"use client";

import { useId } from "react";
import { addObservation, undoObservation } from "@/app/actions/records";
import { Chips, invalid, Problem, type FormStudent } from "./follow-up-form";
import { useToast } from "./toast";
import { useSave } from "./use-save";
import buttons from "./button.module.css";
import form from "./follow-up-form.module.css";

export const categories = [
  { value: "academic", label: "Academic" },
  { value: "behaviour", label: "Behaviour" },
  { value: "well_being", label: "Well-being" },
];

/** A dated note. The page or sheet around it says which student it is about. */
export function ObservationForm({ student, className = "", onSaved }: { student: FormStudent; className?: string; onSaved: () => void }) {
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
      <input type="hidden" name="student" value={student.code} />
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
