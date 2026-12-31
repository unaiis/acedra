"use client";

import { useActionState } from "react";
import { setPassword } from "@/app/actions/auth";
import { SubmitButton } from "./button";
import { Field } from "./field";
import styles from "@/app/(account)/account.module.css";

export function PasswordForm({ label, button, email }: { label: string; button: string; email: string }) {
  const [state, action] = useActionState(setPassword, {});
  return (
    <form action={action} className={styles.form}>
      {/* Lets password managers save the password for the right account. */}
      <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
      <Field
        label={label}
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={12}
        help="At least 12 characters. A short sentence works well."
        error={state.error}
        required
      />
      <SubmitButton busy="Saving…">{button}</SubmitButton>
    </form>
  );
}
