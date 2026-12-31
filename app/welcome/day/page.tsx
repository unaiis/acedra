import type { Metadata } from "next";
import { finishOnboarding } from "@/app/actions/auth";
import { LinkButton, SubmitButton } from "@/components/button";
import { getQueue } from "@/lib/onboarding";
import { requireNewMentor } from "@/lib/session";
import { Shell } from "../shell";
import styles from "../welcome.module.css";
import { DayStage } from "./day-stage";

export const metadata: Metadata = { title: "Your day" };

export default async function YourDayPage() {
  const { supabase } = await requireNewMentor();
  const queue = await getQueue(supabase);

  return (
    <Shell
      step={3}
      title="Start each day from one queue."
      body="Overdue comes first, then by due date. No student is ranked. Each item ends with a short note on what happened."
      problem="Promises to students and parents are easy to forget, and nobody can see what is still open."
      actions={
        <>
          <form action={finishOnboarding} className={styles.wide}>
            <SubmitButton busy="Opening…">Open my dashboard</SubmitButton>
          </form>
          <div className={styles.pair}>
            <LinkButton tone="soft" href="/welcome/records">
              Back
            </LinkButton>
          </div>
        </>
      }
    >
      <DayStage {...queue} />
    </Shell>
  );
}
