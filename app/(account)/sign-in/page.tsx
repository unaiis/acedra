import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DemoButton } from "@/components/demo-button";
import { getSession } from "@/lib/session";
import { SignInForm } from "./form";
import styles from "../account.module.css";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage() {
  const { person } = await getSession();
  if (person) redirect("/dashboard");

  return (
    <>
      <h1>Sign in</h1>
      <p className={styles.lead}>Use the email your institute has for you.</p>
      <SignInForm />
      <p className={styles.note}>No account yet? Your institute’s admin creates it and sends you an invite.</p>
      <section className={styles.demo} aria-labelledby="demo">
        <h2 id="demo">Just looking?</h2>
        <p>Open the app as a sample mentor. No email needed, and all students are made up.</p>
        <DemoButton tone="soft" />
      </section>
    </>
  );
}
