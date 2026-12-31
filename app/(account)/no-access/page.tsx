import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { SubmitButton } from "@/components/button";
import { DemoButton } from "@/components/demo-button";
import { getSession } from "@/lib/session";
import styles from "../account.module.css";

export const metadata: Metadata = { title: "No access" };

export default async function NoAccessPage() {
  const { email, isDemo, person } = await getSession();
  if (email === null) redirect("/sign-in");
  if (person?.role === "mentor") redirect("/dashboard");

  if (isDemo) {
    return (
      <>
        <h1>Your demo has ended</h1>
        <p className={styles.lead}>Demos are deleted after 7 days. You can start a new one with fresh sample data.</p>
        <DemoButton>Start a new demo</DemoButton>
      </>
    );
  }

  return (
    <>
      <h1>Your account is not ready yet</h1>
      <p className={styles.lead}>
        {email} is not connected to a mentor at your institute. Ask your admin to check the email address.
      </p>
      <form action={signOut} className={styles.actions}>
        <SubmitButton busy="Signing out…">Sign out</SubmitButton>
      </form>
      <section className={styles.demo} aria-labelledby="demo">
        <h2 id="demo">Just looking?</h2>
        <p>Open the app as a sample mentor instead. All students are made up.</p>
        <DemoButton tone="soft" />
      </section>
    </>
  );
}
