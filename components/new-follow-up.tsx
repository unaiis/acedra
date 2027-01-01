"use client";

import { useId, useRef, useState, useTransition } from "react";
import { unstable_rethrow, usePathname, useRouter, useSearchParams } from "next/navigation";
import { createFollowUp, undoFollowUp, type Errors, type SaveResult } from "@/app/actions/follow-ups";
import type { FormOptions } from "@/lib/follow-ups";
import { Drawer } from "./drawer";
import { clearError, FollowUpFields, focusFirst, invalid, Problem, StudentCard, type FormStudent } from "./follow-up-form";
import { useToast } from "./toast";
import buttons from "./button.module.css";
import styles from "./follow-up-form.module.css";

type Props = {
  options: FormOptions;
  /** Set on a profile. Without it, the form asks for the student. */
  student?: FormStudent;
  choices?: { name: string; students: { code: string; name: string }[] }[];
  className?: string;
};

export function NewFollowUp({ className, ...props }: Props) {
  const [open, setOpen] = useState(false);
  // Closing keeps what was typed. Saving starts a new, empty form.
  const [round, setRound] = useState(0);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        New follow-up
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} title="New follow-up">
        <FollowUpForm
          key={round}
          {...props}
          onSaved={() => {
            setOpen(false);
            setRound(round + 1);
          }}
        />
      </Drawer>
    </>
  );
}

type FormProps = Omit<Props, "className"> & {
  /** False when the sheet around the form already shows the student. */
  card?: boolean;
  /** Quick add chooses the next page itself. */
  stay?: boolean;
  onSaved: () => void;
};

export function FollowUpForm({ options, student, choices, card = true, stay, onSaved }: FormProps) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const path = usePathname();
  const query = useSearchParams().toString();
  const toast = useToast();
  const [saving, startSaving] = useTransition();
  const [errors, setErrors] = useState<Errors>({});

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
        focusFirst(form.current, result.errors);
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
      if (stay) return;
      if (path !== list || !student) router.push(query && student ? `${list}?${query}` : list, { scroll: false });
    });
  }

  return (
    <form ref={form} className={styles.form} onSubmit={save} onChange={(event) => clearError(event, setErrors)} noValidate>
      {student && !card ? (
        <input type="hidden" name="student" value={student.code} />
      ) : student ? (
        <StudentCard student={student} />
      ) : (
        <div className={styles.field}>
          <label htmlFor={`${id}-s`}>Student</label>
          <select id={`${id}-s`} name="student" defaultValue="" {...invalid(errors, "student", id)}>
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
          <Problem errors={errors} name="student" id={id} />
        </div>
      )}
      <FollowUpFields options={options} errors={errors} />
      <div role="alert">
        <Problem errors={errors} name="form" id={id} />
      </div>
      <button type="submit" className={`${buttons.button} ${buttons.main}`} disabled={saving}>
        {saving ? "Saving…" : "Save follow-up"}
      </button>
    </form>
  );
}
