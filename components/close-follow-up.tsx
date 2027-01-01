"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { closeFollowUp, reopenFollowUp, type CloseResult, type Errors } from "@/app/actions/follow-ups";
import type { FormOptions } from "@/lib/follow-ups";
import { AskFields } from "./ask-fields";
import { Drawer } from "./drawer";
import { Chips, clearError, FollowUpFields, focusFirst, invalid, Problem, StudentCard, type FormStudent } from "./follow-up-form";
import { useToast } from "./toast";
import buttons from "./button.module.css";
import styles from "./follow-up-form.module.css";

/** What the drawer needs to know about one open follow-up. */
export type ClosingItem = {
  id: string;
  title: string;
  type: string;
  owner: string;
  due: string;
  late: boolean;
  /** A call the mentor makes to a parent. Only then can closing also add to the contact log. */
  callsParent: boolean;
  /** A follow-up is about one student or one test. */
  student: FormStudent | null;
  test: { name: string; meta: string } | null;
  /** The test or the correction request decides who owns the next step. */
  ownerStays?: boolean;
};

const notResolved = "First follow-up was not fully resolved.";

const CloseContext = createContext<(item: ClosingItem) => void>(() => {});

/** One drawer for the whole page. Any button inside can open it with useCloseFollowUp. */
export function CloseFollowUpProvider({ options, children }: { options: FormOptions; children: React.ReactNode }) {
  const [item, setItem] = useState<ClosingItem | null>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("Close follow-up");
  const saved = useRef(false);

  function show(next: ClosingItem) {
    // The same follow-up opens as it was left. Another one starts empty.
    if (next.id !== item?.id) setTitle("Close follow-up");
    setItem(next);
    setOpen(true);
  }

  return (
    <CloseContext value={show}>
      {children}
      <Drawer
        open={open}
        title={title}
        onClose={() => {
          setOpen(false);
          // After saving, the button that opened the drawer goes away with its row.
          if (saved.current) document.getElementById("content")?.focus({ preventScroll: true });
          saved.current = false;
        }}
      >
        {item && (
          <Form
            key={item.id}
            item={item}
            options={options}
            onTitle={setTitle}
            onSaved={() => {
              setOpen(false);
              setItem(null);
              saved.current = true;
            }}
          />
        )}
      </Drawer>
    </CloseContext>
  );
}

export function CloseFollowUpButton({ item, children, ...props }: { item: ClosingItem } & Omit<React.ComponentProps<"button">, "onClick">) {
  const show = useContext(CloseContext);
  return (
    <button type="button" {...props} onClick={() => show(item)}>
      {children}
    </button>
  );
}

function Form({
  item,
  options,
  onTitle,
  onSaved,
}: {
  item: ClosingItem;
  options: FormOptions;
  onTitle: (title: string) => void;
  onSaved: () => void;
}) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const toast = useToast();
  const [saving, startSaving] = useTransition();
  const [errors, setErrors] = useState<Errors>({});
  const [outcome, setOutcome] = useState("");
  const [log, setLog] = useState(true);
  const [step, setStep] = useState<"close" | "next">("close");
  // Once opened, the second step stays, so going back loses nothing.
  const [reachedNext, setReachedNext] = useState(false);
  const about = (item.student ?? item.test)!;
  const cancels = outcome === "no_longer_needed";
  const needsNext = outcome === "partly_resolved" || outcome === "not_resolved";

  function choose(value: string) {
    setOutcome(value);
    onTitle(value === "no_longer_needed" ? "Cancel follow-up" : "Close follow-up");
    // Not resolved often means nobody answered, so a call is not logged unless the mentor says so.
    setLog(value !== "not_resolved");
  }

  function go(to: "close" | "next") {
    setErrors({});
    setStep(to);
    onTitle(to === "next" ? "Set the next follow-up" : "Close follow-up");
    if (to === "next") setReachedNext(true);
  }

  useEffect(() => {
    if (reachedNext) form.current?.querySelector<HTMLElement>(step === "next" ? "[name=title]" : "[name=closeNote]")?.focus();
  }, [step, reachedNext]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (step === "close" && needsNext) {
      const note = String(data.get("closeNote")).trim();
      if (note) return go("next");
      const missing = { closeNote: "Write what happened." };
      setErrors(missing);
      focusFirst(form.current, missing);
      return;
    }
    startSaving(async () => {
      let result: CloseResult;
      try {
        result = await closeFollowUp(data);
      } catch (error) {
        unstable_rethrow(error);
        result = { ok: false, errors: { form: "Nothing was saved. Check your internet, then try again. What you wrote is still here." } };
      }
      if (!result.ok) {
        setErrors(result.errors);
        focusFirst(form.current, result.errors);
        return;
      }
      const { contact, next } = result;
      onSaved();
      toast({
        title: cancels ? "Follow-up cancelled" : next ? "Next follow-up saved" : "Follow-up closed",
        detail: cancels
          ? "Moved to Cancelled with your reason"
          : next
            ? `The first note stays in ${item.student ? "the student’s history" : "Completed"}${contact ? " · added to contact log" : ""}`
            : contact
              ? "Moved to Completed · added to contact log"
              : "Moved to Completed with your note",
        undo: () => reopenFollowUp(item.id, contact, next),
        undone: "Follow-up is open again",
        undoneDetail: `${about.name} · ${item.title}`,
      });
    });
  }

  return (
    <form ref={form} className={styles.form} onSubmit={submit} onChange={(event) => clearError(event, setErrors)} noValidate>
      <input type="hidden" name="followUp" value={item.id} />
      {/* The first step stays in the form, hidden, so both steps are saved together. */}
      <div className={styles.form} hidden={step === "next"}>
        <div className={styles.about}>
          <strong>{item.title}</strong>
          <p>
            {about.name} · {item.student ? `${item.student.code} · ${item.student.batch}` : item.test?.meta} · Owner: {item.owner}
          </p>
          <span className={item.late ? styles.late : styles.due}>{item.due}</span>
        </div>
        <Chips
          name="outcome"
          label="How did it go?"
          errors={errors}
          id={id}
          value={outcome}
          onChange={choose}
          items={[
            { value: "resolved", label: "Resolved" },
            { value: "partly_resolved", label: "Partly resolved" },
            { value: "not_resolved", label: "Not resolved" },
            { value: "no_longer_needed", label: "No longer needed" },
          ]}
        />
        <div className={styles.field}>
          <label htmlFor={`${id}-c`}>{cancels ? "Reason · required" : "Outcome note · required"}</label>
          <textarea id={`${id}-c`} name="closeNote" rows={4} maxLength={2000} {...invalid(errors, "closeNote", id)} />
          <Problem errors={errors} name="closeNote" id={id} />
        </div>
        {item.callsParent && !cancels && (
          <label className={styles.check}>
            <input type="checkbox" name="log" checked={log} onChange={(event) => setLog(event.target.checked)} />
            Also add to contact log (phone · {options.todayLabel})
          </label>
        )}
      </div>
      {reachedNext && (
        <div className={styles.form} hidden={step === "close"}>
          {item.student && !item.ownerStays ? (
            <>
              <StudentCard student={item.student} />
              <FollowUpFields
                options={options}
                errors={errors}
                start={{ title: item.title, type: item.type, due: options.days[1].value, note: notResolved }}
              />
            </>
          ) : (
            <>
              <p className={styles.topic}>
                {about.name} · {item.student ? `${item.student.code} · ${item.student.batch}` : item.test?.meta}
              </p>
              <AskFields errors={errors} owner={item.owner} today={options.today} days={options.days} start={{ title: item.title, note: notResolved }} />
            </>
          )}
        </div>
      )}
      <div role="alert">
        <Problem errors={errors} name="form" id={id} />
      </div>
      <div className={styles.buttons}>
        <button type="submit" className={`${buttons.button} ${buttons.main}`} disabled={saving}>
          {saving
            ? "Saving…"
            : step === "next"
              ? "Save next follow-up"
              : needsNext
                ? "Set the next follow-up"
                : cancels
                  ? "Cancel follow-up"
                  : "Close follow-up"}
        </button>
        {step === "next" && (
          <button type="button" className={`${buttons.button} ${buttons.soft}`} disabled={saving} onClick={() => go("close")}>
            Back to the outcome
          </button>
        )}
      </div>
      <p className={styles.hint}>
        {step === "next"
          ? "Saving closes the first follow-up with your note and opens this one."
          : cancels
            ? "It moves to Cancelled with your reason. Nothing is deleted."
            : "Not resolved or partly resolved asks you to set the next follow-up."}
      </p>
    </form>
  );
}
