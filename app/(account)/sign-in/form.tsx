"use client";

import { useActionState } from "react";
import { signIn } from "@/app/actions/auth";
import { LinkButton, SubmitButton } from "@/components/button";
import { Field } from "@/components/field";
import styles from "../account.module.css";

export function SignInForm() {
  const [state, action] = useActionState(signIn, {});
  return (
    <form action={action} className={styles.form}>
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="username"
        defaultValue={state.email}
        invalid={state.wrongDetails}
        required
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        invalid={state.wrongDetails}
        error={state.error}
        required
      />
      <div className={styles.actions}>
        <SubmitButton busy="Signing in…">Sign in</SubmitButton>
        <LinkButton tone="soft" href="/reset-password">
          Forgot password?
        </LinkButton>
      </div>
    </form>
  );
}
