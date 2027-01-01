"use client";

import { useRef, useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import type { Errors } from "@/app/actions/follow-ups";
import { clearError, focusFirst } from "./follow-up-form";
import styles from "./follow-up-form.module.css";

/** Sends one form, keeps what was typed when it fails, and shows what to fix. */
export function useSave<T extends { ok: true }>(action: (form: FormData) => Promise<T | { ok: false; errors: Errors }>, what: string, onSaved: (result: T, data: FormData) => void) {
  const form = useRef<HTMLFormElement>(null);
  const [saving, startSaving] = useTransition();
  const [errors, setErrors] = useState<Errors>({});
  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startSaving(async () => {
      let result: T | { ok: false; errors: Errors };
      try {
        result = await action(data);
      } catch (error) {
        unstable_rethrow(error);
        result = { ok: false, errors: { form: `The ${what} was not saved. Check your internet, then try again. What you wrote is still here.` } };
      }
      if (result.ok) return onSaved(result, data);
      setErrors(result.errors);
      focusFirst(form.current, result.errors);
    });
  }
  const props = {
    ref: form,
    className: styles.form,
    onSubmit: save,
    onChange: (event: React.FormEvent<HTMLFormElement>) => clearError(event, setErrors),
    noValidate: true,
  };
  return { props, form, saving, errors };
}
