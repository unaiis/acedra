"use client";

import { useId, useState } from "react";
import { followUpRequest, undoFollowUp } from "@/app/actions/follow-ups";
import { AskFields } from "@/components/ask-fields";
import { Avatar } from "@/components/avatar";
import { LinkButton } from "@/components/button";
import { Drawer } from "@/components/drawer";
import { Problem } from "@/components/follow-up-form";
import { useToast } from "@/components/toast";
import { useSave } from "@/components/use-save";
import buttons from "@/components/button.module.css";
import form from "@/components/follow-up-form.module.css";
import type { RequestRow } from "@/lib/requests";
import shared from "../follow-ups/follow-ups.module.css";
import styles from "./assessments.module.css";

type Props = { rows: RequestRow[]; today: string; days: { value: string; label: string }[] };
const tone = { waiting: styles.waiting, accepted: styles.good, rejected: styles.neutral };
const aboutStudent = ({ student }: RequestRow) => `${student.name} · ${student.code} · ${student.batch}`;

export function RequestList({ rows, today, days }: Props) {
  const [id, setId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const row = rows.find((item) => item.id === id);
  if (!rows.length)
    return (
      <section className={shared.card}>
        <h2>No correction requests yet</h2>
        <p className={shared.soft}>To report a wrong record, open a student and choose Attendance.</p>
      </section>
    );
  const waiting = rows.filter((item) => item.status === "waiting").length;
  return (
    <section className={shared.card}>
      <h2>Correction requests</h2>
      <p className={shared.soft}>
        {waiting} waiting, {rows.length - waiting} decided. The teacher decides; you follow up if a request gets stuck.
      </p>
      <table role="table" aria-label="Correction requests" className={`${styles.table} ${styles.requests}`}>
        <thead role="rowgroup">
          <tr role="row">
            {["Student", "Record", "Decides", "Status"].map((name) => (
              <th key={name} role="columnheader">
                {name}
              </th>
            ))}
            <th role="columnheader">
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((item) => (
            <tr key={item.id} role="row">
              <td role="cell" className={styles.student}>
                <Avatar name={item.student.name} photo={item.student.photo} size={36} />
                <span>
                  <strong>{item.student.name}</strong>
                  <span>
                    {item.student.code} · {item.student.batch}
                  </span>
                </span>
              </td>
              <td role="cell" className={styles.record}>
                <strong>{item.record}</strong>
                <span>{item.problem}</span>
              </td>
              <td role="cell" data-label="Decides">
                {item.decides}
              </td>
              <td role="cell">
                <span className={tone[item.status]}>{item.tag}</span>
              </td>
              <td role="cell" className={styles.action}>
                {item.start && (
                  <button
                    type="button"
                    aria-label={`Follow up: ${item.record}, ${item.student.name}`}
                    onClick={() => {
                      setId(item.id);
                      setOpen(true);
                    }}
                  >
                    Follow up
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Drawer open={open} title="Follow up on request" onClose={() => setOpen(false)}>
        {row?.start && !row.asked && (
          <RequestForm
            key={row.id}
            row={row}
            start={row.start}
            today={today}
            days={days}
            onSaved={(followUp) => {
              setOpen(false);
              toast({
                title: "Follow-up saved",
                detail: "The teacher still decides. Acedra sends no message",
                undo: () => undoFollowUp(followUp),
                undone: "Follow-up removed",
                undoneDetail: aboutStudent(row),
              });
            }}
          />
        )}
        {row?.asked && (
          <div className={form.form}>
            <p className={form.topic}>{aboutStudent(row)}</p>
            <div className={form.about}>
              <strong>{row.asked.title}</strong>
              <p>
                Owner: {row.decides} · {row.asked.due}
              </p>
            </div>
            <p>You already have an open follow-up for this request. Close it with a note when the teacher has decided.</p>
            <LinkButton href="/follow-ups">Open Follow-ups</LinkButton>
          </div>
        )}
      </Drawer>
    </section>
  );
}

type FormProps = Omit<Props, "rows"> & { row: RequestRow; start: { title: string; note: string }; onSaved: (id: string) => void };

function RequestForm({ row, start, today, days, onSaved }: FormProps) {
  const id = useId();
  const { props, saving, errors } = useSave(followUpRequest, "follow-up", (result) => onSaved(result.id));
  return (
    <form {...props}>
      <input type="hidden" name="request" value={row.id} />
      <p className={form.topic}>{aboutStudent(row)}</p>
      <AskFields errors={errors} owner={row.decides} today={today} days={days} start={start} />
      <div role="alert">
        <Problem errors={errors} name="form" id={id} />
      </div>
      <button type="submit" className={`${buttons.button} ${buttons.main}`} disabled={saving}>
        {saving ? "Saving…" : "Save follow-up"}
      </button>
    </form>
  );
}
