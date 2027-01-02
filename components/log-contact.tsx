"use client";

import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { createFollowUp, undoFollowUp } from "@/app/actions/follow-ups";
import { logContact, undoContact } from "@/app/actions/parent-contacts";
import type { FormOptions } from "@/lib/follow-ups";
import { Drawer } from "./drawer";
import { Chips, FollowUpFields, invalid, Problem, StudentCard, type FormStudent } from "./follow-up-form";
import { useToast } from "./toast";
import { useSave } from "./use-save";
import buttons from "./button.module.css";
import styles from "./follow-up-form.module.css";

export type Guardian = { id: string; full_name: string; relation: string; verified: boolean };
/** Who was contacted: one student and the parents on record. */
export type ContactTarget = { student: FormStudent; guardians: Guardian[] };
type Props = ContactTarget & { options: FormOptions };
/** What is already chosen when the form opens. */
export type ContactStart = { channel: string; guardian: string };
export type SavedContact = { id: string; detail: string; happened: string; note: string; relation: string };

/** The button on a student's own page. */
export function LogContact({ startOpen = false, ...props }: Props & { /** Opens the form with the page, such as after downloading a report. */ startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  // Without this, going back to this page or reloading it would open the form again.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("log")) return;
    url.searchParams.delete("log");
    window.history.replaceState(null, "", url);
  }, []);
  return (
    <>
      <button type="button" className={`${buttons.button} ${buttons.main}`} onClick={() => setOpen(true)}>
        Log contact
      </button>
      <ContactDrawer {...props} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

const ContactContext = createContext<(target: ContactTarget) => void>(() => {});

/** One drawer for a page with many students. Any LogContactButton inside can open it. */
export function LogContactProvider({ options, children }: { options: FormOptions; children: React.ReactNode }) {
  const [target, setTarget] = useState<ContactTarget | null>(null);
  const [open, setOpen] = useState(false);
  const saved = useRef(false);
  return (
    <ContactContext
      value={(next) => {
        setTarget(next);
        setOpen(true);
      }}
    >
      {children}
      {target && (
        <ContactDrawer
          key={target.student.code}
          {...target}
          options={options}
          open={open}
          onSaved={() => (saved.current = true)}
          onClose={() => {
            setOpen(false);
            // After saving, the button that opened the drawer goes away with its row.
            // This runs twice: first while the drawer still covers the page, then when it has closed.
            if (!saved.current || document.querySelector("dialog[open]")) return;
            document.getElementById("content")?.focus({ preventScroll: true });
            saved.current = false;
          }}
        />
      )}
    </ContactContext>
  );
}

export function LogContactButton({ target, children, ...props }: { target: ContactTarget } & Omit<React.ComponentProps<"button">, "onClick">) {
  const show = useContext(ContactContext);
  return (
    <button type="button" {...props} onClick={() => show(target)}>
      {children}
    </button>
  );
}

/** Says what was saved, with one Undo for the contact and its follow-up. */
export function useContactToast() {
  const toast = useToast();
  return (name: string, contact: SavedContact, followUp?: { id: string; due: string }) =>
    toast({
      title: followUp ? "Contact and follow-up saved" : "Contact saved",
      detail: followUp ? `${name} · ${followUp.due}` : contact.detail,
      undo: async () => (!followUp || (await undoFollowUp(followUp.id))) && undoContact(contact.id),
      undone: followUp ? "Contact and follow-up removed" : "Contact removed",
      undoneDetail: name,
    });
}

function ContactDrawer({ open, onClose, onSaved, ...props }: Props & { open: boolean; onClose: () => void; onSaved?: () => void }) {
  // Closing keeps what was typed. Saving starts a new, empty form.
  const [round, setRound] = useState(0);
  // Set when the contact is saved and its follow-up is still to be written.
  const [saved, setSaved] = useState<SavedContact | null>(null);
  const toast = useContactToast();

  function finish(contact: SavedContact, followUp?: { id: string; due: string }) {
    setSaved(null);
    setRound(round + 1);
    onSaved?.();
    onClose();
    toast(props.student.name, contact, followUp);
  }

  return (
    <Drawer
      open={open}
      title={saved ? "New follow-up" : "Log contact"}
      // The contact is already saved, so closing here only skips the follow-up.
      onClose={() => (saved ? finish(saved) : onClose())}
    >
      {saved ? (
        <NextForm {...props} contact={saved} onSaved={(followUp) => finish(saved, followUp)} />
      ) : (
        <ContactForm key={round} {...props} onSaved={(contact) => (contact.happened === "spoke" ? finish(contact) : setSaved(contact))} />
      )}
    </Drawer>
  );
}

type ContactFormProps = ContactTarget & {
  /** False when the sheet around the form already shows the student, and the parent when there is only one. */
  card?: boolean;
  start?: ContactStart;
  onSaved: (contact: SavedContact) => void;
};

export function ContactForm({ student, guardians, card = true, start, onSaved }: ContactFormProps) {
  const id = useId();
  const [channel, setChannel] = useState(start?.channel ?? "phone");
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
      {card ? <StudentCard student={student} /> : <input type="hidden" name="student" value={student.code} />}
      {!card && guardians.length < 2 ? (
        <input type="hidden" name="guardian" value={guardians[0]?.id ?? ""} />
      ) : (
        <div key={student.code} className={styles.field}>
          <label htmlFor={`${id}-g`}>Spoke with</label>
          {guardians.length > 1 ? (
            <select id={`${id}-g`} name="guardian" defaultValue={(guardians.find((row) => row.id === start?.guardian) ?? guardians[0]).id} {...invalid(errors, "guardian", id)}>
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
      )}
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

export function NextForm({ student, options, contact, onSaved }: Props & { contact: SavedContact; onSaved: (followUp: { id: string; due: string }) => void }) {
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
