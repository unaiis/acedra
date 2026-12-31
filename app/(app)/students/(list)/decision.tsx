"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { decideReview } from "@/app/actions/reviews";
import { useToast } from "@/components/toast";
import type { Decision } from "@/lib/reviews";
import { decisionName } from "./decision-name";
import styles from "./students.module.css";

type Props = { id: string; code: string; name: string; decision: Decision | null; on: string | null };

export function DecisionChoice({ id, code, name, decision, on }: Props) {
  const [chosen, setChosen] = useOptimistic(decision);
  const [failed, setFailed] = useState(false);
  const [saving, startSaving] = useTransition();
  const toast = useToast();

  function choose(next: Decision) {
    if (saving || next === decision) return;
    setFailed(false);
    startSaving(async () => {
      setChosen(next);
      let saved = false;
      try {
        saved = await decideReview(id, next);
      } catch (error) {
        unstable_rethrow(error);
      }
      setFailed(!saved);
      if (saved)
        toast({
          title: "Decision saved",
          detail: `${name} · ${decisionName[next]}`,
          undo: () => decideReview(id, decision),
          undone: "Decision taken back",
          undoneDetail: `${name} · ${decision ? decisionName[decision] : "Waiting for your decision"}`,
        });
    });
  }

  return (
    <div className={styles.decision}>
      <h3 id="decision">Your decision</h3>
      <div role="group" aria-labelledby="decision">
        {(Object.keys(decisionName) as Decision[]).map((key) => (
          <button key={key} type="button" aria-pressed={chosen === key} aria-disabled={saving} onClick={() => choose(key)}>
            {chosen === key && <span aria-hidden="true">✓</span>}
            {decisionName[key]}
          </button>
        ))}
      </div>
      {failed ? (
        <p role="alert" className={styles.failed}>
          Your decision was not saved. Check your internet, then choose again.
        </p>
      ) : saving ? (
        <p>Saving…</p>
      ) : decision ? (
        <p>
          Saved {on}: {decisionName[decision].toLowerCase()}.{" "}
          {decision === "attention_needed" && (
            <>
              Add a follow-up from <Link href={`/students/${code}/follow-ups?from=review`}>{name}’s profile</Link>. You can change this at any time.
            </>
          )}
          {decision === "no_action_now" && `${name} leaves the review list tomorrow. You can change this today.`}
          {decision === "more_info_needed" && `${name} stays on the review list. You can change this at any time.`}
        </p>
      ) : (
        <p>Attention needed asks for a follow-up. Your choice is saved with the date.</p>
      )}
    </div>
  );
}
