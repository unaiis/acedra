"use client";

import { useId, useState } from "react";
import type { Errors, FieldName } from "@/app/actions/follow-ups";
import type { FormOptions } from "@/lib/follow-ups";
import { Avatar } from "./avatar";
import styles from "./follow-up-form.module.css";

export type FormStudent = { code: string; name: string; photo: string | null; batch: string };

export function Problem({ errors, name, id }: { errors: Errors; name: FieldName | "form"; id: string }) {
  return errors[name] ? (
    <p id={`${id}-${name}`} className={styles.error}>
      {errors[name]}
    </p>
  ) : null;
}

export const invalid = (errors: Errors, name: FieldName, id: string) => ({
  "aria-invalid": errors[name] ? true : undefined,
  "aria-describedby": errors[name] ? `${id}-${name}` : undefined,
});

/** Moves the keyboard to the first field that needs fixing. */
export function focusFirst(form: HTMLFormElement | null, errors: Errors) {
  const order: FieldName[] = ["category", "observation", "record", "problem", "guardian", "channel", "happened", "contactNote", "outcome", "closeNote", "student", "title", "type", "owner", "teacher", "due", "note"];
  const first = order.find((name) => errors[name]);
  if (first) form?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
}

/** Takes a red message away as soon as its field is changed. */
export function clearError(event: React.FormEvent<HTMLFormElement>, setErrors: React.Dispatch<React.SetStateAction<Errors>>) {
  const name = (event.target as HTMLInputElement).name;
  const field = (name === "date" ? "due" : name) as FieldName;
  setErrors((errors) => (errors[field] ? { ...errors, [field]: undefined } : errors));
}

type ChipsProps = {
  name: FieldName;
  label: string;
  items: { value: string; label: string }[];
  errors: Errors;
  id: string;
  /** Give value and onChange together, or start for a value the browser keeps. */
  value?: string;
  onChange?: (value: string) => void;
  start?: string;
};

export function Chips({ name, label, items, errors, id, value, onChange, start }: ChipsProps) {
  return (
    <fieldset className={styles.field} role="radiogroup" {...invalid(errors, name, id)}>
      <legend>{label}</legend>
      <div className={styles.chips}>
        {items.map((item) => (
          <label key={item.value}>
            <input
              type="radio"
              name={name}
              value={item.value}
              {...(onChange
                ? { checked: value === item.value, onChange: () => onChange(item.value) }
                : { defaultChecked: start === item.value })}
            />
            <span aria-hidden="true">✓</span>
            {item.label}
          </label>
        ))}
      </div>
      {name !== "due" && <Problem errors={errors} name={name} id={id} />}
    </fieldset>
  );
}

export function StudentCard({ student }: { student: FormStudent }) {
  return (
    <div className={styles.student}>
      <input type="hidden" name="student" value={student.code} />
      <Avatar name={student.name} photo={student.photo} size={36} />
      <div>
        <p className={styles.name}>{student.name}</p>
        <p>
          {student.code} · {student.batch}
        </p>
      </div>
    </div>
  );
}

type FieldsProps = { options: FormOptions; errors: Errors; start?: { title?: string; type?: string; due?: string; note?: string } };

/** What, type, owner, date and note. Used for a new follow-up and for the next one after closing. */
export function FollowUpFields({ options, errors, start }: FieldsProps) {
  const id = useId();
  const [owner, setOwner] = useState("me");
  const [due, setDue] = useState(start?.due ?? "none");
  return (
    <>
      <div className={styles.field}>
        <label htmlFor={`${id}-t`}>What needs doing</label>
        <input
          id={`${id}-t`}
          name="title"
          type="text"
          maxLength={200}
          autoComplete="off"
          defaultValue={start?.title}
          {...invalid(errors, "title", id)}
        />
        <Problem errors={errors} name="title" id={id} />
      </div>
      <Chips
        name="type"
        label="Type"
        errors={errors}
        id={id}
        start={start?.type}
        items={[
          { value: "review", label: "Review" },
          { value: "support", label: "Support" },
          { value: "parent_concern", label: "Parent concern" },
          { value: "other", label: "Other" },
        ]}
      />
      <Chips
        name="owner"
        label="Owner"
        errors={errors}
        id={id}
        value={owner}
        onChange={setOwner}
        items={[
          { value: "me", label: "Me" },
          { value: "teacher", label: "Subject teacher" },
          ...(options.hasHead ? [{ value: "head", label: "Academic Head" }] : []),
        ]}
      />
      {owner === "teacher" && (
        <Chips
          name="teacher"
          label="Which teacher"
          errors={errors}
          id={id}
          items={options.teachers.map((teacher) => ({ value: teacher.id, label: teacher.name }))}
        />
      )}
      <div className={styles.field}>
        <Chips
          name="due"
          label="Due date (optional)"
          errors={errors}
          id={id}
          value={due}
          onChange={setDue}
          items={[{ value: "none", label: "No date" }, ...options.days, { value: "pick", label: "Pick date" }]}
        />
        {due === "pick" && (
          <input
            name="date"
            type="date"
            aria-label="Date"
            min={options.today}
            defaultValue={options.days[1].value}
            {...invalid(errors, "due", id)}
          />
        )}
        <Problem errors={errors} name="due" id={id} />
      </div>
      <div className={styles.field}>
        <label htmlFor={`${id}-n`}>Note (optional)</label>
        <textarea id={`${id}-n`} name="note" rows={4} maxLength={2000} defaultValue={start?.note} {...invalid(errors, "note", id)} />
        <Problem errors={errors} name="note" id={id} />
      </div>
    </>
  );
}
