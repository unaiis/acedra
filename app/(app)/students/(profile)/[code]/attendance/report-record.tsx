"use client";

import { useId, useState } from "react";
import { reportRecord, undoReport } from "@/app/actions/records";
import { Drawer } from "@/components/drawer";
import { invalid, Problem } from "@/components/follow-up-form";
import { useToast } from "@/components/toast";
import { useSave } from "@/components/use-save";
import buttons from "@/components/button.module.css";
import form from "@/components/follow-up-form.module.css";
import styles from "../records.module.css";

export type Reported = { code: string; name: string; batch: string };
type Props = { student: Reported; records: { value: string; label: string }[] };

export function ReportRecord(props: Props) {
  const [open, setOpen] = useState(false);
  // Closing keeps what was typed. Saving starts a new, empty form.
  const [round, setRound] = useState(0);
  const toast = useToast();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Report a wrong record
      </button>
      <Drawer open={open} title="Report a wrong record" onClose={() => setOpen(false)}>
        <ReportForm
          key={round}
          {...props}
          onSaved={(id) => {
            setRound(round + 1);
            setOpen(false);
            toast({
              title: "Request saved",
              detail: "The class teacher decides. Acedra sends no message",
              undo: () => undoReport(id),
              undone: "Request removed",
              undoneDetail: props.student.name,
            });
          }}
        />
      </Drawer>
    </>
  );
}

function ReportForm({ student, records, onSaved }: Props & { onSaved: (id: string) => void }) {
  const id = useId();
  const { props, saving, errors } = useSave(reportRecord, "request", (result) => onSaved(result.id));
  return (
    <form {...props}>
      <input type="hidden" name="student" value={student.code} />
      <p className={styles.about}>
        {student.name} · {student.code} · {student.batch}
      </p>
      <div className={form.field}>
        <label htmlFor={`${id}-r`}>Which record</label>
        <select id={`${id}-r`} name="record" defaultValue={records[0].value} {...invalid(errors, "record", id)}>
          {records.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <Problem errors={errors} name="record" id={id} />
      </div>
      <div className={form.field}>
        <p className={form.hint}>Who decides</p>
        <p className={styles.decides}>
          <span aria-hidden="true">✓</span> Class teacher
        </p>
      </div>
      <div className={form.field}>
        <label htmlFor={`${id}-p`}>What is wrong · required</label>
        <textarea id={`${id}-p`} name="problem" rows={3} maxLength={2000} required {...invalid(errors, "problem", id)} />
        <Problem errors={errors} name="problem" id={id} />
      </div>
      <div role="alert">
        <Problem errors={errors} name="form" id={id} />
      </div>
      <button type="submit" className={`${buttons.button} ${buttons.main}`} disabled={saving}>
        {saving ? "Saving…" : "Save request"}
      </button>
    </form>
  );
}
