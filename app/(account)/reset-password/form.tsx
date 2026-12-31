"use client";

import { useActionState } from "react";
import { requestReset } from "@/app/actions/auth";
import { LinkButton, SubmitButton } from "@/components/button";
import { Field } from "@/components/field";
import styles from "../account.module.css";

export function ResetForm({ expired }: { expired: boolean }) {
  const [state, action] = useActionState(requestReset, {});

  if (state.sent) {
    return (
      <>
        <h1>Check your email</h1>
        <p className={styles.lead} role="status">
          If {state.email} has an account, a reset link is on its way. It works for 1 hour.
        </p>
        <form action={action} className={styles.actions}>
          <input type="hidden" name="email" value={state.email} />
          <LinkButton href="/sign-in">Back to sign in</LinkButton>
          <SubmitButton tone="soft" busy="Sending…">
            Send again
          </SubmitButton>
        </form>
        <p className={styles.note}>Nothing after a few minutes? Check spam, or ask your admin.</p>
      </>
    );
  }

  return (
    <>
      <h1>Reset your password</h1>
      <p className={styles.lead}>
        {expired
          ? "That reset link has expired or was already used. Enter your email to get a new one."
          : "Enter your email and we will send you a link."}
      </p>
      <form action={action} className={styles.form}>
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={state.email}
          error={state.error}
          required
        />
        <div className={styles.actions}>
          <SubmitButton busy="Sending…">Send reset link</SubmitButton>
          <LinkButton tone="soft" href="/sign-in">
            Back to sign in
          </LinkButton>
        </div>
      </form>
    </>
  );
}
