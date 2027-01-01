"use client";

import { useEffect, useId, useState } from "react";
import { createFollowUp, undoFollowUp } from "@/app/actions/follow-ups";
import { logContact, undoContact } from "@/app/actions/parent-contacts";
import type { FormOptions } from "@/lib/follow-ups";
import { Drawer } from "./drawer";
import { Chips, FollowUpFields, invalid, Problem, StudentCard, type FormStudent } from "./follow-up-form";
import { useToast } from "./toast";
import { useSave } from "./use-save";
import buttons from "./button.module.css";
import styles from "./follow-up-form.module.css";

type Props = {
  student: FormStudent;
  guardians: { id: string; full_name: string; relation: string; verified: boolean }[];
  options: FormOptions;
  /** Opens the form with the page, such as after downloading a report. */
  startOpen?: boolean;
};
type Saved = { id: string; detail: string; happened: string; note: string; relation: string };

export function LogContact(props: Props) {
  const [open, setOpen] = useState(props.startOpen ?? false);
  // Without this, going back to this page or reloading it would open the form again.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("log")) return;
    url.searchParams.delete("log");
    window.history.replaceState(null, "", url);
  }, []);
  // Closing keeps what was typed. Saving starts a new, empty form.
  const [round, setRound] = useState(0);
  // Set when the contact is saved and its follow-up is still to be written.
  const [saved, setSaved] = useState<Saved | null>(null);
  const toast = useToast();

  function finish(contact: Saved, followUp?: { id: string; due: string }) {
    setSaved(null);
    setRound(round + 1);
    setOpen(false);
    toast({
      title: followUp ? "Contact and follow-up saved" : "Contact saved",
      detail: followUp ? `${props.student.name} · ${followUp.due}` : contact.detail,
      undo: async () => (!followUp || (await undoFollowUp(followUp.id))) && undoContact(contact.id),
      undone: followUp ? "Contact and follow-up removed" : "Contact removed",
      undoneDetail: props.student.name,
    });
  }

  return (
    <>
      <button type="button" className={`${buttons.button} ${buttons.main}`} onClick={() => setOpen(true)}>
        Log contact
      </button>
      <Drawer
        open={open}
        title={saved ? "New follow-up" : "Log contact"}
        // The contact is already saved, so closing here only skips the follow-up.
        onClose={() => (saved ? finish(saved) : setOpen(false))}
      >
        {saved ? (
          <NextForm {...props} contact={saved} onSaved={(followUp) => finish(saved, followUp)} />
        ) : (
          <ContactForm key={round} {...props} onSaved={(contact) => (contact.happened === "spoke" ? finish(contact) : setSaved(contact))} />
        )}
      </Drawer>
    </>
  );
}

function ContactForm({ student, guardians, onSaved }: Props & { onSaved: (contact: Saved) => void }) {
  const id = useId();
  const [channel, setChannel] = useState("phone");
  const [happened, setHappened] = useState("spoke");
  const { props, saving, errors } = useSave(logContact, "contact", (result, data) =>
    onSaved({
      id: result.id,
      detail: result.detail,
      happened,
      note: String(data.get("contactNote")).trim(),
      relation: guardians.find((row) => row.id === data.get("guardian"))?.relation ?? "Parent",
    }),
  );
  const nameOf = (row: Props["guardians"][number]) => `${row.full_name} · ${row.relation} · ${row.verified ? "Verified" : "Not verified"}`;
  return (
    <form {...props}>
      <StudentCard student={student} />
      <div className={styles.field}>
        <label htmlFor={`${id}-g`}>Spoke with</label>
        {guardians.length > 1 ? (
          <select id={`${id}-g`} name="guardian" defaultValue={guardians[0].id} {...invalid(errors, "guardian", id)}>
            {guardians.map((row) => (
              <option key={row.id} value={row.id}>
                {nameOf(row)}
              </option>
            ))}
          </select>
        ) : (
          <>
            <input type="hidden" name="guardian" value={guardians[0].id} />
            <input id={`${id}-g`} type="text" readOnly value={nameOf(guardians[0])} />
          </>
        )}
        <Problem errors={errors} name="guardian" id={id} />
      </div>
      <Chips
        name="channel"
        label="Channel"
        errors={errors}
        id={id}
        value={channel}
        onChange={setChannel}
        items={[
          { value: "phone", label: "Phone call" },
          { value: "whatsapp", label: "WhatsApp" },
          { value: "meeting", label: "Meeting" },
        ]}
      />
      <Chips
        name="happened"
        label="What happened"
        errors={errors}
        id={id}
        value={happened}
        onChange={setHappened}
        items={[
          { value: "spoke", label: "Spoke" },
          { value: "not_reached", label: "Not reached" },
          { value: "concern_raised", label: "Concern raised" },
        ]}
      />
      <div className={styles.field}>
        <label htmlFor={`${id}-n`}>Note and parent feedback</label>
        <textarea id={`${id}-n`} name="contactNote" rows={4} maxLength={2000} {...invalid(errors, "contactNote", id)} />
        <Problem errors={errors} name="contactNote" id={id} />
      </div>
      <div role="alert">
        <Problem errors={errors} name="form" id={id} />
      </div>
      <button type="submit" className={`${buttons.button} ${buttons.main}`} disabled={saving}>
        {saving ? "Saving…" : "Save contact"}
      </button>
      <p className={styles.hint}>Not reached or Concern raised opens a follow-up.</p>
    </form>
  );
}

function NextForm({ student, options, contact, onSaved }: Props & { contact: Saved; onSaved: (followUp: { id: string; due: string }) => void }) {
  const id = useId();
  const missed = contact.happened === "not_reached";
  const { props, form, saving, errors } = useSave(createFollowUp, "follow-up", (result) => onSaved({ id: result.id, due: result.due }));
  useEffect(() => form.current?.querySelector<HTMLElement>("[name=title]")?.focus(), [form]);
  return (
    <form {...props}>
      <input type="hidden" name="origin" value={contact.happened} />
      <p role="status">
        Contact saved. {missed ? "Now set when to try again." : "Now say who will answer the concern."}
      </p>
      <StudentCard student={student} />
      <FollowUpFields
        options={options}
        errors={errors}
        start={
          missed
            ? { title: `Call ${contact.relation.toLowerCase()} again`, due: options.days[0].value }
            : { type: "parent_concern", due: options.days[0].value, note: contact.note }
        }
      />
      <div role="alert">
        <Problem errors={errors} name="form" id={id} />
      </div>
      <button type="submit" className={`${buttons.button} ${buttons.main}`} disabled={saving}>
        {saving ? "Saving…" : "Save follow-up"}
      </button>
    </form>
  );
}
