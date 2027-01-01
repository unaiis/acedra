"use client";

import { useId, useState } from "react";
import type { Errors } from "@/app/actions/follow-ups";
import { Chips, invalid, Problem } from "./follow-up-form";
import styles from "./follow-up-form.module.css";

type Props = {
  errors: Errors;
  owner: string;
  today: string;
  days: { value: string; label: string }[];
  start: { title: string; note?: string };
};

/** What, date and note for a follow-up with a teacher. The test or the correction request decides who owns it. */
export function AskFields({ errors, owner, today, days, start }: Props) {
  const id = useId();
  const [due, setDue] = useState(days[1].value);
  return (
    <>
      <div className={styles.field}>
        <label htmlFor={`${id}-t`}>What needs doing</label>
        <input id={`${id}-t`} name="title" type="text" maxLength={200} autoComplete="off" defaultValue={start.title} {...invalid(errors, "title", id)} />
        <Problem errors={errors} name="title" id={id} />
      </div>
      <div className={styles.field}>
        <p className={styles.hint}>Owner</p>
        <p className={styles.fixed}>
          <span aria-hidden="true">✓</span> {owner}
        </p>
      </div>
      <div className={styles.field}>
        <Chips
          name="due"
          label="Due date (optional)"
          errors={errors}
          id={id}
          value={due}
          onChange={setDue}
          items={[{ value: "none", label: "No date" }, ...days, { value: "pick", label: "Pick date" }]}
        />
        {due === "pick" && <input name="date" type="date" aria-label="Date" min={today} defaultValue={days[1].value} {...invalid(errors, "due", id)} />}
        <Problem errors={errors} name="due" id={id} />
      </div>
      <div className={styles.field}>
        <label htmlFor={`${id}-n`}>Note (optional)</label>
        <textarea
          id={`${id}-n`}
          name="note"
          rows={4}
          maxLength={2000}
          defaultValue={start.note}
          placeholder="Acedra records this follow-up and sends no message. Speak to the teacher directly."
          {...invalid(errors, "note", id)}
        />
        <Problem errors={errors} name="note" id={id} />
      </div>
    </>
  );
}
