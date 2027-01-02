"use client";

import { useParams, useRouter } from "next/navigation";
import { createContext, Suspense, use, useContext, useEffect, useRef, useState, useTransition } from "react";
import { ObservationForm } from "@/components/add-observation";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { Drawer } from "@/components/drawer";
import { Icon } from "@/components/icon";
import { ContactForm, NextForm, useContactToast, type ContactStart, type SavedContact } from "@/components/log-contact";
import { FollowUpForm } from "@/components/new-follow-up";
import form from "@/components/follow-up-form.module.css";
import type { QuickAddData } from "@/lib/quick-add";
import { NoStudents } from "./dashboard/today";
import { matches, RowInside } from "./students/(list)/phone-students";
import { readRecent } from "./students/recent";
import phone from "./students/phone.module.css";
import styles from "./quick-add.module.css";

const kinds = [
  { key: "observation", label: "Observation", title: "Quick add" },
  { key: "follow-up", label: "Follow-up", title: "New follow-up" },
  { key: "contact", label: "Log contact", title: "Log contact" },
] as const;
type Kind = (typeof kinds)[number]["key"];
type Student = QuickAddData["students"][number];

const QuickAddContext = createContext<(kind: Kind, start?: ContactStart) => void>(() => {});

/** Opens Quick add from code. A contact can start with its channel and parent chosen. */
export const useQuickAdd = () => useContext(QuickAddContext);

/** Opens Quick add. On a student's page that student is already chosen. */
export function QuickAddButton({ kind = "observation", ...props }: { kind?: Kind } & Omit<React.ComponentProps<"button">, "onClick">) {
  const show = useQuickAdd();
  return <button type="button" {...props} onClick={() => show(kind)} />;
}

/** One sheet on a phone for a note, a follow-up or a parent contact, from any page. */
export function QuickAddProvider({ data, children }: { data: Promise<QuickAddData | null>; children: React.ReactNode }) {
  const { code: here } = useParams<{ code?: string }>();
  const [open, setOpen] = useState(false);
  // Each opening starts a new, empty form.
  const [round, setRound] = useState(0);
  const [kind, setKind] = useState<Kind>("observation");
  const [start, setStart] = useState<ContactStart>();
  const [code, setCode] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  // Set when a contact is saved and its follow-up is still to be written.
  const [saved, setSaved] = useState<{ contact: SavedContact; student: Student } | null>(null);
  const [asking, setAsking] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const contactToast = useContactToast();
  const openStudent = useOpenStudent();

  function show(next: Kind, contact?: ContactStart) {
    setRound(round + 1);
    setKind(next);
    setStart(contact);
    setCode(here ?? null);
    setChoosing(false);
    setSaved(null);
    setOpen(true);
  }

  function done(student: Student) {
    setSaved(null);
    setOpen(false);
    openStudent(student.code);
  }

  function finishContact(student: Student, contact: SavedContact, followUp?: { id: string; due: string }) {
    done(student);
    contactToast(student.name, contact, followUp);
  }

  /** Returns false when the sheet has to stay open. */
  function mayClose() {
    if (choosing) {
      setChoosing(false);
      return false;
    }
    if (saved) return true;
    const typed = [...(sheet.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("textarea, input[type=text]") ?? [])];
    if (!typed.some((field) => field.value.trim())) return true;
    setAsking(true);
    return false;
  }

  const title = saved ? "New follow-up" : choosing ? "Choose student" : kinds.find((item) => item.key === kind)!.title;
  return (
    <QuickAddContext value={show}>
      {children}
      <Drawer
        open={open}
        title={title}
        mayClose={mayClose}
        // The contact is already saved, so closing here only skips the follow-up.
        onClose={() => (saved ? finishContact(saved.student, saved.contact) : setOpen(false))}
      >
        {round > 0 && (
          <div ref={sheet} key={round} className={styles.sheet}>
            <Suspense fallback={<p role="status">Getting your students…</p>}>
              <Inside
                data={data}
                {...{ kind, setKind, start, code, setCode, choosing, setChoosing, saved }}
                onContact={(student, contact) => (contact.happened === "spoke" ? finishContact(student, contact) : setSaved({ contact, student }))}
                onNext={(followUp) => finishContact(saved!.student, saved!.contact, followUp)}
                onDone={done}
              />
            </Suspense>
          </div>
        )}
      </Drawer>
      <Discard
        open={asking}
        onKeep={() => {
          setAsking(false);
          // A browser may close the sheet by force, such as on a second Back. What was typed is still in it.
          setOpen(true);
        }}
        onDiscard={() => {
          setAsking(false);
          setOpen(false);
        }}
      />
    </QuickAddContext>
  );
}

type InsideProps = {
  data: Promise<QuickAddData | null>;
  kind: Kind;
  setKind: (kind: Kind) => void;
  start?: ContactStart;
  code: string | null;
  setCode: (code: string) => void;
  choosing: boolean;
  setChoosing: (choosing: boolean) => void;
  saved: { contact: SavedContact; student: Student } | null;
  onContact: (student: Student, contact: SavedContact) => void;
  onNext: (followUp: { id: string; due: string }) => void;
  onDone: (student: Student) => void;
};

function Inside({ data, kind, setKind, start, code, setCode, choosing, setChoosing, saved, onContact, onNext, onDone }: InsideProps) {
  const loaded = use(data);
  const [missing, setMissing] = useState(false);
  const change = useRef<HTMLButtonElement>(null);
  if (!loaded) return <NotLoaded />;
  const { students, options, me } = loaded;
  if (!students.length) return <NoStudents />;
  if (saved) return <NextForm student={saved.student} guardians={saved.student.guardians} options={options} contact={saved.contact} onSaved={onNext} />;

  const student = students.find((row) => row.code === code);
  // Only the forms need a student. Until one is chosen nothing can be sent.
  const blank = { code: "", name: "", photo: null, batch: "" };
  const parent = kind === "contact" && student?.guardians.length === 1 ? student.guardians[0] : null;
  const noParent = kind === "contact" && student && !student.guardians.length;

  return (
    <>
      {choosing && (
        <Choose
          students={students}
          me={me}
          onChoose={(chosen) => {
            setCode(chosen);
            setMissing(false);
            setChoosing(false);
            requestAnimationFrame(() => change.current?.focus());
          }}
        />
      )}
      {/* Hidden, not removed: what was typed stays while changing the student or the kind. */}
      <div
        className={styles.forms}
        hidden={choosing}
        onSubmitCapture={(event) => {
          if (student) return;
          event.preventDefault();
          event.stopPropagation();
          setMissing(true);
          change.current?.focus();
        }}
      >
        <div className={styles.kinds} role="group" aria-label="What to add">
          {kinds.map(({ key, label }) => (
            <button key={key} type="button" aria-pressed={key === kind} data-first={key === kind || undefined} onClick={() => setKind(key)}>
              {label}
            </button>
          ))}
        </div>
        <div className={form.field}>
          <p className={styles.label}>Student</p>
          <div className={styles.student}>
            {student && <Avatar name={student.name} photo={student.photo} size={36} />}
            <div>
              <p className={form.name}>
                {student ? student.name : "No student chosen"}
                {parent && ` · ${parent.relation} (${parent.full_name})`}
              </p>
              <p>
                {student ? `${student.code} · ${student.batch}` : "Choose who this is about"}
                {parent && ` · ${parent.verified ? "Verified" : "Not verified"} contact`}
              </p>
            </div>
            <button
              ref={change}
              type="button"
              aria-label={student ? "Change student" : "Choose student"}
              aria-describedby={missing ? "quick-add-student" : undefined}
              onClick={() => setChoosing(true)}
            >
              {student ? "Change" : "Choose"}
            </button>
          </div>
          <p id="quick-add-student" role="alert" className={form.error}>
            {missing && "Choose a student."}
          </p>
        </div>
        <div hidden={kind !== "observation"}>
          <ObservationForm student={student ?? blank} onSaved={() => onDone(student!)} />
        </div>
        <div hidden={kind !== "follow-up"}>
          <FollowUpForm student={student ?? blank} options={options} card={false} stay onSaved={() => onDone(student!)} />
        </div>
        <div hidden={kind !== "contact" || Boolean(noParent)}>
          <ContactForm student={student ?? blank} guardians={student?.guardians ?? []} start={start} card={false} onSaved={(contact) => onContact(student!, contact)} />
        </div>
        {noParent && <p role="status">No parent on record. Ask the office to add one.</p>}
      </div>
    </>
  );
}

/** The last opened students first, then everyone A to Z. */
function Choose({ students, me, onChoose }: { students: Student[]; me: string; onChoose: (code: string) => void }) {
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const recent = readRecent(me).split(",");
  const place = ({ code }: Student) => (recent.includes(code) ? recent.indexOf(code) : recent.length);
  const words = text.trim().toLowerCase();
  const found = students.filter((row) => matches(row, words)).sort((a, b) => place(a) - place(b) || a.name.localeCompare(b.name));
  return (
    <div className={styles.choose}>
      <label className={phone.search}>
        <Icon name="search" />
        <input
          ref={input}
          // Not type text: this is a search, not something to save.
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={60}
          aria-label="Search your students"
          placeholder="Search name, ID or roll no."
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <p className="sr-only" role="status">
        {words && (found.length ? `${found.length} found` : "No student found")}
      </p>
      <ul className={`${phone.list} ${styles.list}`}>
        {found.map((row) => (
          <li key={row.code}>
            <button type="button" onClick={() => onChoose(row.code)}>
              <RowInside row={row} />
            </button>
          </li>
        ))}
        {!found.length && (
          <li className={styles.none}>
            <strong>No student found</strong>
            <p>Check the spelling, or try the ID or roll number.</p>
          </li>
        )}
      </ul>
    </div>
  );
}

function NotLoaded() {
  const router = useRouter();
  const [trying, startTrying] = useTransition();
  return (
    <div className={styles.none}>
      <strong>Your students did not load</strong>
      <p>Check your internet, then try again.</p>
      <Button disabled={trying} onClick={() => startTrying(() => router.refresh())}>
        {trying ? "Trying…" : "Try again"}
      </Button>
    </div>
  );
}

function Discard({ open, onKeep, onDiscard }: { open: boolean; onKeep: () => void; onDiscard: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  return (
    <dialog ref={dialog} className={styles.discard} aria-labelledby="discard-title" aria-describedby="discard-text" onClose={() => open && onKeep()}>
      <h2 id="discard-title">Discard what you wrote?</h2>
      <p id="discard-text">It is not saved yet. If you discard it, the text is lost.</p>
      <button type="button" onClick={onKeep}>
        Keep writing
      </button>
      <button type="button" onClick={onDiscard}>
        Discard
      </button>
    </dialog>
  );
}

const from: Record<string, string> = { "/dashboard": "dashboard", "/profile": "dashboard", "/follow-ups": "follow-ups", "/parent-communication": "parent-communication" };

/** After saving, the student's quick view shows the new record. Back returns to the page before. */
function useOpenStudent() {
  const router = useRouter();
  return (code: string) => {
    const { pathname: path, search } = window.location;
    const to = `/students/${code}`;
    if (path === to) return;
    const query = new URLSearchParams(path.startsWith("/students") || path === "/search" ? search : "");
    if (path === "/search") query.set("from", "search");
    if (from[path]) query.set("from", from[path]);
    router.push(query.size ? `${to}?${query}` : to);
  };
}
