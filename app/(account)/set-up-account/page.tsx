import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PasswordForm } from "@/components/password-form";
import { getMyBatches } from "@/lib/onboarding";
import { getSession } from "@/lib/session";
import styles from "../account.module.css";

export const metadata: Metadata = { title: "Set up your account" };

export default async function SetUpAccountPage() {
  const { supabase, email, isDemo, person } = await getSession();
  if (email === null) redirect("/invite-expired");
  if (isDemo) redirect("/dashboard");
  if (!person) redirect("/no-access");
  const batches = await getMyBatches(supabase);

  return (
    <>
      <h1>Set up your account</h1>
      <p className={styles.lead}>Your admin created this account for you. Choose a password to finish.</p>
      <dl className={styles.facts}>
        <div>
          <dt>Name</dt>
          <dd>{person.full_name}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{email}</dd>
        </div>
        <div>
          <dt>Your batches</dt>
          <dd>{batches.map((batch) => batch.name).join(" · ") || "None yet"}</dd>
        </div>
      </dl>
      <p className={styles.note}>Something wrong? Ask your admin to change it.</p>
      <PasswordForm label="Password" button="Set password and continue" email={email} />
    </>
  );
}
