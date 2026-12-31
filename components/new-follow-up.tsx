"use client";

import { useId, useRef, useState, useTransition } from "react";
import { unstable_rethrow, usePathname, useRouter, useSearchParams } from "next/navigation";
import { createFollowUp, undoFollowUp, type SaveResult } from "@/app/actions/follow-ups";
import type { FormOptions } from "@/lib/follow-ups";
import { Avatar } from "./avatar";
import { useToast } from "./toast";
import buttons from "./button.module.css";
import styles from "./new-follow-up.module.css";

type Student = { code: string; name: string; photo: string | null; batch: string };
type Props = {
  options: FormOptions;
  /** Set on a profile. Without it, the form asks for the student. */
  student?: Student;
  choices?: { name: string; students: { code: string; name: string }[] }[];
  className?: string;
};
type Errors = Extract<SaveResult, { ok: false }>["errors"];

export function NewFollowUp({ className, ...props }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  // Closing keeps what was typed. Saving starts a new, empty form.
  const [round, setRound] = useState(0);

  function open() {
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLElement>("select, input[name=title]")?.focus();
  }

  return (
    <>
      <button type="button" className={className} onClick={open}>
        New follow-up
      </button>
      <dialog
        ref={dialog}
        className={styles.drawer}
        aria-labelledby={title}
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      >
        <div className={styles.inside}>
          <header>
            <h2 id={title}>New follow-up</h2>
            <button type="button" className={styles.close} aria-label="Close" onClick={() => dialog.current?.close()}>
              <svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                <path d="M1 1l10 10M11 1L1 11" />
              </svg>
            </button>
          </header>
          <Form
            key={round}
            {...props}
            onSaved={() => {
              dialog.current?.close();
              setRound(round + 1);
            }}
          />
        </div>
      </dialog>
    </>
  );
}

function Form({ options, student, choices, onSaved }: Omit<Props, "className"> & { onSaved: () => void }) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const path = usePathname();
  const from = useSearchParams().get("from");
  const toast = useToast();
  const [saving, startSaving] = useTransition();
  const [errors, setErrors] = useState<Errors>({});
  const [owner, setOwner] = useState("me");
  const [due, setDue] = useState("none");

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startSaving(async () => {
      let result: SaveResult;
      try {
        result = await createFollowUp(data);
      } catch (error) {
        unstable_rethrow(error);
        result = { ok: false, errors: { form: "The follow-up was not saved. Check your internet, then try again. What you wrote is still here." } };
      }
      if (!result.ok) {
        setErrors(result.errors);
        const first = ["student", "title", "type", "owner", "teacher", "due", "note"].find((name) => name in result.errors);
        if (first) form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
        return;
      }
      const { id: saved, code, student: name, due: when } = result;
      const list = student ? `/students/${code}/follow-ups` : "/follow-ups";
      onSaved();
      toast({
        title: "Follow-up saved",
        detail: `${name} · ${when}`,
        undo: () => undoFollowUp(saved),
        undone: "Follow-up removed",
      });
      if (path !== list || !student) router.push(from && student ? `${list}?from=${from}` : list, { scroll: false });
    });
  }

  const problem = (name: keyof Errors) =>
    errors[name] && (
      <p id={`${id}-${name}`} className={styles.error}>
        {errors[name]}
      </p>
    );
  const invalid = (name: keyof Errors) => ({
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${id}-${name}` : undefined,
  });
  const chips = (
    name: "type" | "owner" | "teacher" | "due",
    label: string,
    items: { value: string; label: string }[],
    control?: { value: string; set: (value: string) => void },
  ) => (
    <fieldset className={styles.field} role="radiogroup" {...invalid(name)}>
      <legend>{label}</legend>
      <div className={styles.chips}>
        {items.map((item) => (
          <label key={item.value}>
            <input
              type="radio"
              name={name}
              value={item.value}
              {...(control && { checked: control.value === item.value, onChange: () => control.set(item.value) })}
            />
            <span aria-hidden="true">✓</span>
            {item.label}
          </label>
        ))}
      </div>
      {name !== "due" && problem(name)}
    </fieldset>
  );

  return (
    <form ref={form} className={styles.form} onSubmit={save} noValidate>
      {student ? (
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
      ) : (
        <div className={styles.field}>
          <label htmlFor={`${id}-s`}>Student</label>
          <select id={`${id}-s`} name="student" defaultValue="" {...invalid("student")}>
            <option value="" disabled>
              Choose a student
            </option>
            {choices?.map((batch) => (
              <optgroup key={batch.name} label={batch.name}>
                {batch.students.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.name} · {item.code}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {problem("student")}
        </div>
      )}
      <div className={styles.field}>
        <label htmlFor={`${id}-t`}>What needs doing</label>
        <input id={`${id}-t`} name="title" type="text" maxLength={200} autoComplete="off" {...invalid("title")} />
        {problem("title")}
      </div>
      {chips("type", "Type", [
        { value: "review", label: "Review" },
        { value: "support", label: "Support" },
        { value: "parent_concern", label: "Parent concern" },
        { value: "other", label: "Other" },
      ])}
      {chips(
        "owner",
        "Owner",
        [
          { value: "me", label: "Me" },
          { value: "teacher", label: "Subject teacher" },
          ...(options.hasHead ? [{ value: "head", label: "Academic Head" }] : []),
        ],
        { value: owner, set: setOwner },
      )}
      {owner === "teacher" &&
        chips("teacher", "Which teacher", options.teachers.map((teacher) => ({ value: teacher.id, label: teacher.name })))}
      <div className={styles.field}>
        {chips(
          "due",
          "Due date (optional)",
          [{ value: "none", label: "No date" }, ...options.days, { value: "pick", label: "Pick date" }],
          { value: due, set: setDue },
        )}
        {due === "pick" && (
          <input name="date" type="date" aria-label="Date" min={options.today} defaultValue={options.days[1].value} {...invalid("due")} />
        )}
        {problem("due")}
      </div>
      <div className={styles.field}>
        <label htmlFor={`${id}-n`}>Note (optional)</label>
        <textarea id={`${id}-n`} name="note" rows={4} maxLength={2000} {...invalid("note")} />
        {problem("note")}
      </div>
      <div role="alert">{problem("form")}</div>
      <button type="submit" className={`${buttons.button} ${buttons.main}`} disabled={saving}>
        {saving ? "Saving…" : "Save follow-up"}
      </button>
    </form>
  );
}
