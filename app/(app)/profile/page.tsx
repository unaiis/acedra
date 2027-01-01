import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { Avatar } from "@/components/avatar";
import { SubmitButton } from "@/components/button";
import { DemoLabel } from "@/components/demo-label";
import { getMyBatches } from "@/lib/onboarding";
import { requireMentor } from "@/lib/session";
import styles from "./profile.module.css";

export const metadata: Metadata = { title: "Your profile" };

const help = [
  ["Why does a result show Pending?", "The teacher has not entered it yet. It is never counted as 0."],
  ["Who can change attendance?", "The class teacher. Mentors only as an authorised backup."],
  ["Does Acedra message parents?", "No. Contact them by phone or WhatsApp, then log it."],
];

/** Opens from the photo on Today. On a phone there is no side menu to sign out from. */
export default async function ProfilePage() {
  const { supabase, isDemo, person } = await requireMentor();
  const batches = await getMyBatches(supabase);
  return (
    <div className={styles.page} data-phone-page>
      <header>
        <Link href="/dashboard" aria-label="Back to Today">
          <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 1L1 7l6 6" />
          </svg>
        </Link>
        <h1>Your profile</h1>
      </header>
      <section className={styles.card} aria-label="Account">
        <div className={styles.who}>
          <Avatar name={person.full_name} photo={null} size={56} />
          <div>
            <p className={styles.name}>{person.full_name}</p>
            <p>Mentor</p>
          </div>
        </div>
        <p>Assigned batches</p>
        {batches.length ? (
          <ul>
            {batches.map((batch) => (
              <li key={batch.name}>
                {batch.name} · {batch.students.length}
              </li>
            ))}
          </ul>
        ) : (
          <p>None yet</p>
        )}
        <p className={styles.note}>Accounts and batches are set up by your admin.</p>
      </section>
      {isDemo && (
        <section className={styles.card} aria-label="Demo">
          <DemoLabel />
          <p>Only you can see your changes. They are deleted after 7 days.</p>
        </section>
      )}
      <section className={styles.card} aria-labelledby="profile-help">
        <h2 id="profile-help">Help</h2>
        <dl>
          {help.map(([question, answer]) => (
            <div key={question}>
              <dt>{question}</dt>
              <dd>{answer}</dd>
            </div>
          ))}
        </dl>
      </section>
      <form action={signOut}>
        <SubmitButton tone="soft" busy={isDemo ? "Ending…" : "Signing out…"}>
          {isDemo ? "End demo" : "Sign out"}
        </SubmitButton>
      </form>
    </div>
  );
}
