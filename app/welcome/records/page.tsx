import type { Metadata } from "next";
import { finishOnboarding } from "@/app/actions/auth";
import { LinkButton, SubmitButton } from "@/components/button";
import { getSampleRecord } from "@/lib/onboarding";
import { requireNewMentor } from "@/lib/session";
import { Shell } from "../shell";
import styles from "../welcome.module.css";
import { RecordsStage } from "./records-stage";

export const metadata: Metadata = { title: "Records" };

export default async function RecordsPage() {
  const { supabase } = await requireNewMentor();
  const record = await getSampleRecord(supabase);

  return (
    <Shell
      step={2}
      title="Records come to you. You don’t type them."
      body="Teachers enter attendance and marks. You add what only a mentor knows: notes, parent contact and follow-ups."
      problem="Information sits in many tools, and a missing mark can look like a low score."
      actions={
        <>
          <LinkButton href="/welcome/day">Next: how your day works</LinkButton>
          <div className={styles.pair}>
            <LinkButton tone="soft" href="/welcome">
              Back
            </LinkButton>
            <form action={finishOnboarding}>
              <SubmitButton tone="plain" busy="Opening…">
                Skip to my dashboard
              </SubmitButton>
            </form>
          </div>
        </>
      }
    >
      {record ? <RecordsStage record={record} /> : <p>Records appear here when you have students.</p>}
    </Shell>
  );
}
