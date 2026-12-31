import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PasswordForm } from "@/components/password-form";
import { getSession } from "@/lib/session";
import styles from "../account.module.css";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function NewPasswordPage() {
  const { email, isDemo } = await getSession();
  if (email === null) redirect("/reset-password?expired=1");
  if (isDemo) redirect("/dashboard");

  return (
    <>
      <h1>Choose a new password</h1>
      <p className={styles.lead}>This is for {email}.</p>
      <PasswordForm label="New password" button="Save password and continue" email={email} />
    </>
  );
}
