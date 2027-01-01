"use client";

import { useId, useState } from "react";
import { askTeacher, undoFollowUp } from "@/app/actions/follow-ups";
import { AskFields } from "@/components/ask-fields";
import { Drawer } from "@/components/drawer";
import { Problem } from "@/components/follow-up-form";
import { useToast } from "@/components/toast";
import { useSave } from "@/components/use-save";
import { LinkButton } from "@/components/button";
import buttons from "@/components/button.module.css";
import form from "@/components/follow-up-form.module.css";
import type { Ask } from "@/lib/assessments";

export function AskTeacher({ ask }: { ask: Ask }) {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  return (
    <>
      <button type="button" className={`${buttons.button} ${buttons.main}`} onClick={() => setOpen(true)}>
        Ask teacher
      </button>
      <Drawer open={open} title="Ask teacher" onClose={() => setOpen(false)}>
        {ask.asked ? (
          <div className={form.form}>
            <div className={form.about}>
              <strong>{ask.asked.title}</strong>
              <p>
                Owner: {ask.owner} · {ask.asked.due}
              </p>
            </div>
            <p>You already asked about these marks. Close that follow-up with a note when the marks are in.</p>
            <LinkButton href="/follow-ups">Open Follow-ups</LinkButton>
          </div>
        ) : (
          <AskForm
            ask={ask}
            onSaved={(id) => {
              setOpen(false);
              toast({
                title: "Follow-up saved",
                detail: `Speak to ${ask.speakTo} directly. Acedra sends no message`,
                undo: () => undoFollowUp(id),
                undone: "Follow-up removed",
                undoneDetail: ask.about,
              });
            }}
          />
        )}
      </Drawer>
    </>
  );
}

function AskForm({ ask, onSaved }: { ask: Ask; onSaved: (id: string) => void }) {
  const id = useId();
  const { props, saving, errors } = useSave(askTeacher, "follow-up", (result) => onSaved(result.id));
  return (
    <form {...props}>
      <input type="hidden" name="test" value={ask.id} />
      <p className={form.topic}>{ask.about}</p>
      <AskFields errors={errors} owner={ask.owner} today={ask.today} days={ask.days} start={{ title: ask.title }} />
      <div role="alert">
        <Problem errors={errors} name="form" id={id} />
      </div>
      <button type="submit" className={`${buttons.button} ${buttons.main}`} disabled={saving}>
        {saving ? "Saving…" : "Save follow-up"}
      </button>
    </form>
  );
}
