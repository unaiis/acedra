import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { SubmitButton } from "@/components/button";
import { getSession } from "@/lib/session";
import styles from "../account.module.css";

export const metadata: Metadata = { title: "Account not ready" };

export default async function NoAccessPage() {
  const { email, person } = await getSession();
  if (email === null) redirect("/sign-in");
  if (person?.role === "mentor") redirect("/dashboard");

  return (
    <>
      <h1>Your account is not ready yet</h1>
      <p className={styles.lead}>
        {email} is not connected to a mentor at your institute. Ask your admin to check the email address.
      </p>
      <form action={signOut} className={styles.actions}>
        <SubmitButton busy="Signing out…">Sign out</SubmitButton>
      </form>
    </>
  );
}
